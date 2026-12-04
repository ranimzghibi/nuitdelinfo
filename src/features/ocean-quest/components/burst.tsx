"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { cn } from "@/lib/utils";

type Kind = "bubble" | "glint" | "spark";
type Particle = { kind: Kind; x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; color: string; wobble: number };

export type BurstHandle = {
  /** Fires a burst from a point given as fractions of the canvas (0..1). */
  fire: (x?: number, y?: number, options?: { count?: number; colors?: string[]; power?: number }) => void;
};

const DEFAULT_COLORS = ["#f3c969", "#7fd3dc", "#ffffff"];

/**
 * Bubbles and light glints for reveals: a canvas that only animates while
 * particles are alive. `ambient` keeps a gentle stream of bubbles rising.
 * Does nothing with reduced motion.
 */
export function Burst({ ref, className, ambient = false }: { ref?: Ref<BurstHandle>; className?: string; ambient?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const frame = useRef(0);
  const ambientOn = useRef(ambient);

  const ensureLoop = useRef<() => void>(() => {});

  useEffect(() => {
    ambientOn.current = ambient;
    if (ambient) ensureLoop.current();
  }, [ambient]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = 0;
    let spawn = 0;

    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const { width, height } = el.getBoundingClientRect();
      el.width = Math.max(1, Math.round(width * dpr));
      el.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      const { width, height } = el.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);

      if (ambientOn.current) {
        spawn += dt;
        while (spawn > 0.09) {
          spawn -= 0.09;
          particles.current.push({ kind: "bubble", x: Math.random() * width, y: height + 10, vx: 0, vy: -(30 + Math.random() * 60), r: 1.5 + Math.random() * 4, life: 4 + Math.random() * 4, age: 0, color: "#ffffff", wobble: Math.random() * 6 });
        }
      }

      const alive: Particle[] = [];
      for (const p of particles.current) {
        p.age += dt;
        if (p.age >= p.life) continue;
        const t = p.age / p.life;
        if (p.kind === "bubble") {
          p.vy -= 40 * dt; // buoyancy
          p.x += (p.vx + Math.sin(p.age * 5 + p.wobble) * 18) * dt;
          p.vx *= 1 - dt * 2;
        } else {
          p.vx *= 1 - dt * 2.6;
          p.vy = p.vy * (1 - dt * 2.6) - 14 * dt;
          p.x += p.vx * dt;
        }
        p.y += p.vy * dt;
        const alpha = Math.min(1, (1 - t) * 1.6) * (p.kind === "glint" ? 0.6 + 0.4 * Math.sin(p.age * 30 + p.wobble) : 1);
        ctx.globalAlpha = Math.max(0, alpha);
        if (p.kind === "bubble") {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = Math.max(0, alpha * 0.5);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "glint") {
          const s = p.r * (1 - t * 0.5);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s * 2.2);
          ctx.lineTo(p.x + s * 0.45, p.y);
          ctx.lineTo(p.x, p.y + s * 2.2);
          ctx.lineTo(p.x - s * 0.45, p.y);
          ctx.closePath();
          ctx.moveTo(p.x - s * 2.2, p.y);
          ctx.lineTo(p.x, p.y + s * 0.45);
          ctx.lineTo(p.x + s * 2.2, p.y);
          ctx.lineTo(p.x, p.y - s * 0.45);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1 - t), 0, Math.PI * 2);
          ctx.fill();
        }
        alive.push(p);
      }
      ctx.globalAlpha = 1;
      particles.current = alive;
      frame.current = alive.length || ambientOn.current ? requestAnimationFrame(draw) : 0;
      if (!frame.current) last = 0;
    };

    ensureLoop.current = () => {
      if (reduce || frame.current) return;
      fit();
      frame.current = requestAnimationFrame(draw);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    if (ambientOn.current) ensureLoop.current();
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      fire(x = 0.5, y = 0.5, { count = 46, colors = DEFAULT_COLORS, power = 1 } = {}) {
        const el = canvas.current;
        if (!el) return;
        const { width, height } = el.getBoundingClientRect();
        const ox = x * width;
        const oy = y * height;
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const speed = (80 + Math.random() * 320) * power;
          const kind: Kind = i % 3 === 0 ? "bubble" : i % 3 === 1 ? "glint" : "spark";
          particles.current.push({
            kind,
            x: ox,
            y: oy,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed * 0.8 - (kind === "bubble" ? 60 : 0),
            r: kind === "bubble" ? 2 + Math.random() * 5 : kind === "glint" ? 2 + Math.random() * 2.5 : 1.2 + Math.random() * 2,
            life: 0.9 + Math.random() * 1.1,
            age: 0,
            color: kind === "bubble" ? "#ffffff" : colors[i % colors.length],
            wobble: Math.random() * 6,
          });
        }
        ensureLoop.current();
      },
    }),
    [],
  );

  return <canvas ref={canvas} aria-hidden className={cn("pointer-events-none absolute inset-0 size-full", className)} />;
}
