/**
 * Spin physics for the Mission Wheel, shared by the 3D table and the flat fallback.
 * Pure and frame-rate independent: `stepSpin` advances a mutable state by `dt` seconds.
 *
 *   idle → charging (press and hold) → launch → cruise (until the server answers)
 *        → brake (cubic deceleration onto the drawn segment) → settled
 *
 * The outcome is never decided here. The server draws the segment; the physics only
 * choose how many extra turns to make so the landing is continuous and believable.
 * The wheel turns toward negative angles; the pointer sits at +π/2 in wheel space.
 */
export const SEGMENTS = 5;
export const TAU = Math.PI * 2;
export const SEG = TAU / SEGMENTS;
/** Pegs on the rim: one on each segment border and three in between. */
export const PEGS = SEGMENTS * 4;
const PEG_STEP = TAU / PEGS;

const IDLE_SPEED = -0.07; // rad/s, a slow drift so the table feels alive
const CHARGE_TIME = 1.1; // s to a full charge
const WINDUP = 0.42; // rad pulled back at full charge (anticipation)
const LAUNCH_TIME = 0.42; // s from release to top speed
const MIN_CRUISE = 0.25; // s at top speed before braking can start
const MAX_CRUISE = 12; // s without a server answer before the wheel gives up
const MAX_DT = 0.1; // s; longer frames (background tabs) are clamped

export type SpinPhase = "idle" | "charging" | "launch" | "cruise" | "brake" | "settled";

export type SpinState = {
  phase: SpinPhase;
  /** Wheel angle in radians (unbounded while spinning). */
  angle: number;
  /** Angular velocity in rad/s (negative while spinning). */
  velocity: number;
  /** 0..1 while the spin button is held. */
  charge: number;
  /** 0..1 strength chosen at release: top speed and braking length. */
  power: number;
  /** Seconds spent in the current phase. */
  elapsed: number;
  /** Segment drawn by the server, once known. */
  target: number | null;
  /** True when the spin was abandoned (server error): it stops anywhere. */
  aborted: boolean;
  windupFrom: number;
  launchFrom: number;
  brake: { from: number; distance: number; duration: number } | null;
  /** Unwrapped count of pegs that have passed the pointer. */
  pegCount: number;
  /** Pointer (flapper) deflection, about -1..1, and its velocity. */
  flapper: number;
  flapperVelocity: number;
};

export type SpinEvents = {
  /** Pegs that hit the pointer during this step. */
  ticks: number;
  /** Set on the step where the wheel comes to rest. */
  settled: "target" | "aborted" | null;
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Wheel angle at which segment `i` sits centred under the pointer. */
export function restAngle(segment: number): number {
  return Math.PI / 2 - (segment + 0.5) * SEG;
}

/** Segment currently under the pointer. */
export function segmentAt(angle: number): number {
  return Math.floor(mod(Math.PI / 2 - angle, TAU) / SEG) % SEGMENTS;
}

function pegIndex(angle: number): number {
  return Math.floor((Math.PI / 2 - angle) / PEG_STEP);
}

export function topSpeed(power: number): number {
  return 13 + 11 * power;
}

function brakeMinDuration(power: number): number {
  return 3.4 + 1.3 * power;
}

export function createSpin(angle = restAngle(0)): SpinState {
  return {
    phase: "idle",
    angle,
    velocity: 0,
    charge: 0,
    power: 0.6,
    elapsed: 0,
    target: null,
    aborted: false,
    windupFrom: angle,
    launchFrom: 0,
    brake: null,
    pegCount: pegIndex(angle),
    flapper: 0,
    flapperVelocity: 0,
  };
}

const canStart = (s: SpinState) => s.phase === "idle" || s.phase === "settled";

/** Press: start winding the wheel back. */
export function beginCharge(s: SpinState): boolean {
  if (!canStart(s)) return false;
  s.phase = "charging";
  s.elapsed = 0;
  s.charge = 0;
  s.windupFrom = s.angle;
  s.target = null;
  s.aborted = false;
  return true;
}

/** Cancel a charge without spinning (pointer left the button). */
export function cancelCharge(s: SpinState): void {
  if (s.phase !== "charging") return;
  s.phase = "idle";
  s.elapsed = 0;
  s.charge = 0;
}

/** Release: launch the wheel. `power` defaults to the charge built while holding. */
export function releaseSpin(s: SpinState, power?: number): boolean {
  if (s.phase !== "charging" && !canStart(s)) return false;
  const p = power ?? 0.35 + 0.65 * s.charge;
  s.power = Math.min(1, Math.max(0, p));
  s.phase = "launch";
  s.elapsed = 0;
  s.launchFrom = s.velocity;
  s.target = null;
  s.aborted = false;
  s.brake = null;
  return true;
}

/** The server answered: brake onto this segment as soon as the wheel may. */
export function setTarget(s: SpinState, segment: number): void {
  s.target = mod(Math.round(segment), SEGMENTS);
  s.aborted = false;
}

/** The server failed: stop wherever the wheel happens to land. */
export function abortSpin(s: SpinState): void {
  if (s.phase === "idle" || s.phase === "settled") return;
  s.aborted = true;
  s.target = null;
  if (s.phase === "charging") return cancelCharge(s);
  const v0 = Math.max(1, Math.abs(s.velocity));
  const duration = 1.4;
  s.phase = "brake";
  s.elapsed = 0;
  s.brake = { from: s.angle, distance: (v0 * duration) / 3, duration };
}

/** Jumps straight to the landing: reduced motion, or a stalled animation. */
export function settleNow(s: SpinState, segment: number): void {
  s.target = mod(Math.round(segment), SEGMENTS);
  s.angle = restAngle(s.target);
  s.velocity = 0;
  s.charge = 0;
  s.phase = "settled";
  s.elapsed = 0;
  s.brake = null;
  s.aborted = false;
  s.pegCount = pegIndex(s.angle);
}

/** Back to the idle drift (after the reveal closes). */
export function resetSpin(s: SpinState): void {
  if (s.phase !== "settled") return;
  s.phase = "idle";
  s.elapsed = 0;
  s.target = null;
  s.aborted = false;
  s.brake = null;
}

/**
 * Plans the brake from the current angle and speed: a cubic ease-out whose
 * initial slope equals the current speed (no jolt), long enough to read as
 * friction, ending exactly on the target's rest angle.
 */
export function planBrake(angle: number, velocity: number, target: number, power: number) {
  const v0 = Math.max(1, Math.abs(velocity));
  const minDistance = (v0 * brakeMinDuration(power)) / 3;
  const toRest = mod(angle - restAngle(target), TAU);
  const turns = Math.max(0, Math.ceil((minDistance - toRest) / TAU));
  const distance = toRest + turns * TAU;
  return { from: angle, distance, duration: (3 * distance) / v0 };
}

const easeInQuad = (t: number) => t * t;

/** Advances the simulation. Mutates `s` and reports what happened. */
export function stepSpin(s: SpinState, rawDt: number): SpinEvents {
  const dt = Math.min(MAX_DT, Math.max(0, rawDt));
  const events: SpinEvents = { ticks: 0, settled: null };
  s.elapsed += dt;
  const before = s.angle;

  switch (s.phase) {
    case "idle": {
      s.velocity += (IDLE_SPEED - s.velocity) * Math.min(1, dt * 1.5);
      s.angle += s.velocity * dt;
      break;
    }
    case "charging": {
      s.charge = Math.min(1, s.charge + dt / CHARGE_TIME);
      const eased = 1 - Math.pow(1 - s.charge, 2);
      const goal = s.windupFrom + WINDUP * eased;
      const next = s.angle + (goal - s.angle) * Math.min(1, dt * 10);
      s.velocity = dt > 0 ? (next - s.angle) / dt : 0;
      s.angle = next;
      break;
    }
    case "launch": {
      const t = Math.min(1, s.elapsed / LAUNCH_TIME);
      const vMax = -topSpeed(s.power);
      s.velocity = s.launchFrom + (vMax - s.launchFrom) * easeInQuad(t);
      s.angle += s.velocity * dt;
      if (t >= 1) {
        s.phase = "cruise";
        s.elapsed = 0;
      }
      break;
    }
    case "cruise": {
      s.velocity = -topSpeed(s.power);
      s.angle += s.velocity * dt;
      if (s.target !== null && s.elapsed >= MIN_CRUISE) {
        s.brake = planBrake(s.angle, s.velocity, s.target, s.power);
        s.phase = "brake";
        s.elapsed = 0;
      } else if (s.elapsed >= MAX_CRUISE) {
        abortSpin(s);
      }
      break;
    }
    case "brake": {
      const b = s.brake!;
      const u = Math.min(1, s.elapsed / b.duration);
      const rest = 1 - u;
      s.angle = b.from - b.distance * (1 - rest * rest * rest);
      s.velocity = -((3 * b.distance) / b.duration) * rest * rest;
      if (u >= 1) {
        s.phase = "settled";
        s.elapsed = 0;
        s.velocity = 0;
        events.settled = s.aborted ? "aborted" : "target";
        // Keep numbers small without moving the wheel.
        const wrapped = s.target !== null ? restAngle(s.target) : mod(s.angle, TAU);
        s.angle = wrapped;
        s.pegCount = pegIndex(wrapped);
        if (s.aborted) {
          s.phase = "idle";
          s.aborted = false;
        }
      }
      break;
    }
    case "settled": {
      s.velocity = 0;
      break;
    }
  }

  // Pegs passing the pointer (only while the wheel really moves through them).
  if (!events.settled) {
    const now = pegIndex(s.angle);
    const passed = now - s.pegCount;
    if (passed !== 0) {
      events.ticks = Math.abs(passed);
      s.pegCount = now;
      if (s.phase !== "idle") {
        // Each peg kicks the pointer sideways, against the direction of travel.
        const dir = s.angle < before ? 1 : -1;
        s.flapper = dir * Math.max(Math.abs(s.flapper), 0.55 + Math.min(0.45, Math.abs(s.velocity) / 30));
        s.flapperVelocity = 0;
      }
    }
  }

  // The pointer swings back on a damped spring.
  const k = 220;
  const c = 11;
  s.flapperVelocity += (-k * s.flapper - c * s.flapperVelocity) * dt;
  s.flapper += s.flapperVelocity * dt;
  if (Math.abs(s.flapper) < 1e-4 && Math.abs(s.flapperVelocity) < 1e-3) {
    s.flapper = 0;
    s.flapperVelocity = 0;
  }

  return events;
}

/** True while the wheel is mid-spin (the button stays disabled). */
export function isSpinning(s: SpinState): boolean {
  return s.phase === "launch" || s.phase === "cruise" || s.phase === "brake";
}
