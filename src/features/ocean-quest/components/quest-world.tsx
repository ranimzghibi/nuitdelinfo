"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Stage state shared by the wheel and the hand of missions            */
/* ------------------------------------------------------------------ */

type Stage = {
  /** Code of the mission the wheel just drew (lights it up in the hand). */
  drawn: string | null;
  /** True while the wheel spins: the hand waits so it cannot spoil the result. */
  spinning: boolean;
  setDrawn: (code: string | null) => void;
  setSpinning: (on: boolean) => void;
};

const StageContext = createContext<Stage>({ drawn: null, spinning: false, setDrawn: () => {}, setSpinning: () => {} });
export const useQuestStage = () => use(StageContext);

/** The page is one dive: each zone sits a little deeper. */
export const ZONES = [
  { id: "table", depth: 0, label: "The table" },
  { id: "quest-deeper", depth: 20, label: "Your hand" },
  { id: "jackpot", depth: 60, label: "Community jackpot" },
  { id: "cards", depth: 200, label: "Mystery cards" },
] as const;

/**
 * Ocean Quest as a single descent: surface light at the wheel, darker water
 * at every zone below, marine snow drifting past and a depth gauge on the side.
 */
export function QuestWorld({ children }: { children: ReactNode }) {
  const [drawn, setDrawn] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const stage = useMemo(() => ({ drawn, spinning, setDrawn, setSpinning }), [drawn, spinning]);
  const root = useRef<HTMLDivElement>(null);
  return (
    <StageContext value={stage}>
      <div ref={root} data-quest-world className="quest-world relative isolate mx-[calc(50%-50vw)] -mt-8 -mb-28 w-screen text-white lg:-mb-12">
        <MarineSnow root={root} />
        {children}
        <DepthGauge root={root} />
      </div>
    </StageContext>
  );
}

/* ------------------------------------------------------------------ */
/* Marine snow: drifting motes and bioluminescent glints               */
/* ------------------------------------------------------------------ */

type Mote = { x: number; y: number; r: number; fall: number; sway: number; phase: number; alpha: number; depth: number; glow: boolean; hue: string };

function glowSprite(color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, color);
  grad.addColorStop(0.25, color.replace(/[\d.]+\)$/, "0.45)"));
  grad.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function MarineSnow({ root }: { root: RefObject<HTMLDivElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    const ctx = el?.getContext("2d");
    if (!el || !host || !ctx || reduce) return;
    const sprites = {
      snow: glowSprite("rgba(223,234,241,0.9)"),
      teal: glowSprite("rgba(95,224,210,0.95)"),
      gold: glowSprite("rgba(243,201,105,0.95)"),
    };
    const motes: Mote[] = Array.from({ length: 110 }, (_, i) => {
      const glow = i % 6 === 0;
      return {
        x: Math.random(),
        y: Math.random(),
        r: glow ? 6 + Math.random() * 8 : 2 + Math.random() * 4,
        fall: 0.004 + Math.random() * 0.012,
        sway: 4 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: glow ? 0.5 + Math.random() * 0.5 : 0.12 + Math.random() * 0.35,
        depth: 0.3 + Math.random() * 0.9,
        glow,
        hue: i % 12 === 0 ? "gold" : "teal",
      };
    });
    let raf = 0;
    let last = performance.now();
    let lastScroll = window.scrollY;
    let running = false;

    const fit = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const rect = host.getBoundingClientRect();
      // 0 at the surface (top of the page), 1 at the bottom of the dive.
      const depth = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - h)));
      const scrolled = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000;
      for (const m of motes) {
        m.y += m.fall * dt * (1 + depth) - (scrolled / h) * 0.35 * m.depth;
        if (m.y > 1.05) m.y -= 1.1;
        if (m.y < -0.05) m.y += 1.1;
        const x = m.x * w + Math.sin(t * 0.4 + m.phase) * m.sway;
        const y = m.y * h;
        const twinkle = m.glow ? 0.45 + 0.55 * Math.max(0, Math.sin(t * (0.6 + m.depth) + m.phase)) : 1;
        // Glints wake up as the water gets darker.
        const a = m.alpha * twinkle * (m.glow ? 0.15 + depth * 0.85 : 0.6 + depth * 0.4);
        if (a < 0.01) continue;
        ctx.globalAlpha = a;
        const sprite = m.glow ? sprites[m.hue as "teal" | "gold"] : sprites.snow;
        ctx.drawImage(sprite, x - m.r, y - m.r, m.r * 2, m.r * 2);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
    io.observe(host);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [root, reduce]);

  return (
    <div aria-hidden className="pointer-events-none sticky top-0 z-[-1] mb-[-100svh] h-svh w-full">
      <canvas ref={canvas} className="size-full" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Depth gauge                                                          */
/* ------------------------------------------------------------------ */

function DepthGauge({ root }: { root: RefObject<HTMLDivElement | null> }) {
  const { scrollYProgress } = useScroll({ target: root, offset: ["start start", "end end"] });
  const readout = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [marks, setMarks] = useState<number[]>([0, 0.3, 0.6, 0.9]);
  const [active, setActive] = useState<string>(ZONES[0].id);
  const [shown, setShown] = useState(true);

  // Where each zone starts, as a fraction of the dive.
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const measure = () => {
      const span = Math.max(1, host.scrollHeight - window.innerHeight);
      const top = host.getBoundingClientRect().top + window.scrollY;
      setMarks(ZONES.map((z) => {
        const el = document.getElementById(z.id);
        return el ? Math.min(1, Math.max(0, (el.getBoundingClientRect().top + window.scrollY - top) / span)) : 0;
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    ZONES.forEach((z) => {
      const el = document.getElementById(z.id);
      if (el) io.observe(el);
    });
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [root]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    // Piecewise between the zones' real depths.
    let depth: number = ZONES[ZONES.length - 1].depth;
    for (let i = 0; i < ZONES.length - 1; i++) {
      if (p <= marks[i + 1]) {
        const span = Math.max(1e-6, marks[i + 1] - marks[i]);
        depth = ZONES[i].depth + ((p - marks[i]) / span) * (ZONES[i + 1].depth - ZONES[i].depth);
        break;
      }
    }
    if (readout.current) readout.current.textContent = `${depth > 0.5 ? "−" : ""}${Math.max(0, Math.round(depth))} m`;
    if (fill.current) fill.current.style.transform = `scaleY(${p})`;
    const host = root.current;
    if (host) setShown(host.getBoundingClientRect().bottom > window.innerHeight * 0.55);
  });

  return (
    <nav
      aria-label="Quest depths"
      className={cn("fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 transition-opacity duration-500 xl:flex", shown ? "opacity-100" : "pointer-events-none opacity-0")}
    >
      <p className="text-right font-mono text-[10px] tracking-[0.3em] text-teal-300 uppercase">
        Depth
        <span ref={readout} className="mt-1 block text-sm font-bold tracking-normal text-white normal-case tabular-nums">
          0 m
        </span>
      </p>
      <div className="relative mr-1.5 h-[40vh] w-px bg-white/20">
        <span ref={fill} className="absolute inset-0 origin-top scale-y-0 bg-[linear-gradient(180deg,#7fd3dc,#f3c969)]" aria-hidden />
        {ZONES.map((z, i) => (
          <a
            key={z.id}
            href={`#${z.id}`}
            aria-current={active === z.id ? "location" : undefined}
            className="group absolute right-0 flex translate-x-1/2 -translate-y-1/2 items-center"
            style={{ top: `${marks[i] * 100}%` }}
          >
            <span
              className={cn(
                "label-caps pointer-events-none absolute right-6 bg-water-900/90 px-2 py-1 whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100",
                active === z.id && "opacity-100",
              )}
            >
              {z.depth ? `−${z.depth}` : z.depth} m · {z.label}
            </span>
            <span className={cn("block size-3 rotate-45 border transition-all duration-300", active === z.id ? "scale-125 border-gold-300 bg-gold-300 shadow-[0_0_14px_rgba(243,201,105,0.9)]" : "border-white/60 bg-water-900 group-hover:border-teal-300")} />
          </a>
        ))}
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Editorial zone headings and scroll reveals                           */
/* ------------------------------------------------------------------ */

export function ZoneHeading({ id, zone, kicker, title, children, className }: { id: string; zone: number; kicker: string; title: ReactNode; children?: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const z = ZONES[zone];
  return (
    <div className={cn("mb-10", className)}>
      <p className="label-caps flex items-center gap-3 text-teal-300">
        <span className="font-mono">
          {String(zone + 1).padStart(2, "0")} / {String(ZONES.length).padStart(2, "0")}
        </span>
        <motion.span
          aria-hidden
          className="h-px w-16 origin-left bg-[linear-gradient(90deg,#7fd3dc,#f3c969)]"
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
        <span>
          {z.depth ? `−${z.depth}` : z.depth} m · {kicker}
        </span>
      </p>
      {/* The heading watches the viewport: its word starts clipped, so it can't be observed itself */}
      <motion.h2 id={id} className="chapter-word mt-4 text-[clamp(2.8rem,7.5vw,7rem)] text-white" initial={reduce ? false : "hidden"} whileInView="shown" viewport={{ once: true, margin: "-10% 0px" }}>
        <span className="mask-line pt-[0.06em]">
          <motion.span variants={{ hidden: { y: "105%" }, shown: { y: "0%", transition: { duration: 1.1, ease: [0.16, 1, 0.3, 1] } } }}>{title}</motion.span>
        </span>
      </motion.h2>
      {children && (
        <Reveal delay={0.15} y={16}>
          <div className="mt-4 max-w-2xl text-white/85">{children}</div>
        </Reveal>
      )}
    </div>
  );
}

/** Fades and rises once when scrolled into view (final state with reduced motion). */
export function Reveal({ children, delay = 0, y = 36, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
