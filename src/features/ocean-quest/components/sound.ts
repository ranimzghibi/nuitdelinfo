"use client";

/**
 * Tiny Web Audio synth for casino-style feedback (chip clicks, a win chime).
 * Off by default; the preference lives in localStorage. No audio files.
 */
const KEY = "ocean-pulse:sound";
let ctx: AudioContext | null = null;

export function soundEnabled(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function setSoundEnabled(on: boolean): void {
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable: preference not persisted */
  }
}

function tone(freq: number, start: number, duration: number, type: OscillatorType = "triangle", gain = 0.06, endFreq?: number) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  const t0 = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration);
}

export type Sound = "tick" | "peg" | "whoosh" | "land" | "win" | "flip";

export function play(kind: Sound): void {
  if (typeof window === "undefined" || !soundEnabled()) return;
  ctx ??= new AudioContext();
  if (kind === "tick") tone(880, 0, 0.05, "square", 0.03);
  if (kind === "peg") tone(1300, 0, 0.025, "square", 0.018);
  if (kind === "whoosh") tone(180, 0, 0.45, "sawtooth", 0.025, 720);
  if (kind === "land") [196, 392].forEach((f, i) => tone(f, i * 0.04, 0.35, "sine", 0.07));
  if (kind === "flip") tone(520, 0, 0.12);
  if (kind === "win") [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.25));
}

/** A short haptic tap on phones that support it (ignored elsewhere). */
export function buzz(ms = 10): void {
  if (typeof navigator === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate?.(ms);
}
