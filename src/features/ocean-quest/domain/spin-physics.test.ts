import { describe, expect, it } from "vitest";
import {
  abortSpin,
  beginCharge,
  createSpin,
  isSpinning,
  planBrake,
  PEGS,
  releaseSpin,
  resetSpin,
  restAngle,
  SEGMENTS,
  segmentAt,
  setTarget,
  settleNow,
  stepSpin,
  TAU,
  topSpeed,
  type SpinState,
} from "./spin-physics";

/** Runs the simulation until the wheel settles; returns elapsed seconds and peg ticks. */
function run(s: SpinState, fps: number, answerAfter: number | null, segment: number, limit = 30) {
  const dt = 1 / fps;
  let t = 0;
  let ticks = 0;
  let settled: string | null = null;
  let answered = false;
  const velocities: number[] = [];
  while (t < limit) {
    if (!answered && answerAfter !== null && t >= answerAfter) {
      setTarget(s, segment);
      answered = true;
    }
    const ev = stepSpin(s, dt);
    ticks += ev.ticks;
    velocities.push(s.velocity);
    t += dt;
    if (ev.settled) {
      settled = ev.settled;
      break;
    }
  }
  return { t, ticks, settled, velocities };
}

describe("spin physics", () => {
  it("lands exactly on the drawn segment, whatever the start, power or frame rate", () => {
    for (let segment = 0; segment < SEGMENTS; segment++) {
      for (const start of [0, 1.3, -7.9, 42]) {
        for (const power of [0, 0.6, 1]) {
          for (const fps of [24, 60, 144]) {
            const s = createSpin(start);
            releaseSpin(s, power);
            const res = run(s, fps, 0.3, segment);
            expect(res.settled).toBe("target");
            expect(segmentAt(s.angle)).toBe(segment);
            expect(s.angle).toBeCloseTo(restAngle(segment), 9);
            expect(s.phase).toBe("settled");
          }
        }
      }
    }
  });

  it("waits at top speed for a slow server, then still lands on the segment", () => {
    const s = createSpin();
    releaseSpin(s, 0.5);
    const res = run(s, 60, 4, 3);
    expect(res.settled).toBe("target");
    expect(segmentAt(s.angle)).toBe(3);
    expect(res.t).toBeGreaterThan(4 + 3.4);
  });

  it("never reverses or jolts once launched: speed only rises, then only falls", () => {
    const s = createSpin(0.4);
    releaseSpin(s, 0.8);
    const { velocities } = run(s, 120, 0.2, 2);
    expect(velocities.every((v) => v <= 1e-9)).toBe(true);
    const speeds = velocities.map(Math.abs);
    const peak = speeds.indexOf(Math.max(...speeds));
    for (let i = 1; i <= peak; i++) expect(speeds[i]).toBeGreaterThanOrEqual(speeds[i - 1] - 1e-9);
    for (let i = peak + 1; i < speeds.length; i++) expect(speeds[i]).toBeLessThanOrEqual(speeds[i - 1] + 1e-6);
    // No jump when braking takes over from the cruise: deceleration starts gently.
    const lastTop = speeds.lastIndexOf(Math.max(...speeds));
    expect(speeds[lastTop] - speeds[lastTop + 1]).toBeLessThan(0.15);
    expect(speeds[lastTop]).toBeCloseTo(topSpeed(0.8), 6);
  });

  it("plans a brake whose initial slope matches the current speed", () => {
    const b = planBrake(10, -20, 1, 0.5);
    expect((3 * b.distance) / b.duration).toBeCloseTo(20, 9);
    expect(b.duration).toBeGreaterThanOrEqual(3.4);
    expect(segmentAt(b.from - b.distance)).toBe(1);
  });

  it("winds back while charging, and a stronger charge spins faster", () => {
    const s = createSpin(0);
    expect(beginCharge(s)).toBe(true);
    for (let i = 0; i < 90; i++) stepSpin(s, 1 / 60);
    expect(s.charge).toBe(1);
    expect(s.angle).toBeGreaterThan(0.3);
    releaseSpin(s);
    expect(s.power).toBe(1);
    const weak = createSpin(0);
    beginCharge(weak);
    stepSpin(weak, 0.05);
    releaseSpin(weak);
    expect(weak.power).toBeLessThan(0.45);
  });

  it("counts every peg that passes the pointer and kicks the flapper", () => {
    const s = createSpin(restAngle(0));
    releaseSpin(s, 0.5);
    const startAngle = s.angle;
    let ticks = 0;
    let maxFlap = 0;
    for (let i = 0; i < 60; i++) {
      ticks += stepSpin(s, 1 / 60).ticks;
      maxFlap = Math.max(maxFlap, Math.abs(s.flapper));
    }
    const travelled = startAngle - s.angle;
    expect(ticks).toBeGreaterThanOrEqual(Math.floor(travelled / (TAU / PEGS)) - 1);
    expect(ticks).toBeLessThanOrEqual(Math.ceil(travelled / (TAU / PEGS)) + 1);
    expect(maxFlap).toBeGreaterThan(0.5);
  });

  it("stops anywhere and returns to idle when the server fails", () => {
    const s = createSpin();
    releaseSpin(s, 0.5);
    for (let i = 0; i < 40; i++) stepSpin(s, 1 / 60);
    abortSpin(s);
    let settled = null;
    for (let i = 0; i < 400 && !settled; i++) settled = stepSpin(s, 1 / 60).settled;
    expect(settled).toBe("aborted");
    expect(s.phase).toBe("idle");
    expect(isSpinning(s)).toBe(false);
  });

  it("gives up after a long silence instead of spinning forever", () => {
    const s = createSpin();
    releaseSpin(s, 0.5);
    const res = run(s, 30, null, 0, 20);
    expect(res.settled).toBe("aborted");
  });

  it("refuses a second launch mid-spin and resets to idle after a landing", () => {
    const s = createSpin();
    releaseSpin(s, 0.5);
    stepSpin(s, 1 / 60);
    expect(releaseSpin(s, 1)).toBe(false);
    expect(beginCharge(s)).toBe(false);
    run(s, 60, 0, 4);
    expect(s.phase).toBe("settled");
    resetSpin(s);
    expect(s.phase).toBe("idle");
    expect(beginCharge(s)).toBe(true);
  });

  it("can jump straight to the landing (reduced motion, stalled frames)", () => {
    const s = createSpin(3);
    releaseSpin(s, 1);
    stepSpin(s, 1 / 60);
    settleNow(s, 7);
    expect(s.phase).toBe("settled");
    expect(segmentAt(s.angle)).toBe(2);
    expect(stepSpin(s, 1 / 60)).toEqual({ ticks: 0, settled: null });
  });

  it("clamps long frames so a background tab cannot teleport the wheel", () => {
    const s = createSpin(1);
    releaseSpin(s, 1);
    const before = s.angle;
    stepSpin(s, 5);
    expect(Math.abs(s.angle - before)).toBeLessThan(topSpeed(1) * 0.1 + 1e-9);
  });
});
