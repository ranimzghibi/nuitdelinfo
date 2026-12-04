"use client";

import { ArrowDown, HelpCircle, Maximize2, X } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { useCallback, useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { toast } from "sonner";
import { photo } from "@/config/media";
import { useWebGL } from "@/lib/motion/use-webgl";
import { cn } from "@/lib/utils";
import { abortSpin, beginCharge, cancelCharge, createSpin, PEGS, releaseSpin, resetSpin, restAngle, SEG, setTarget, settleNow, stepSpin, type SpinState } from "../domain/spin-physics";
import { spinWheelAction } from "../server/actions";
import { MissionReveal, type Draw } from "./mission-reveal";
import type { ScreenPoint } from "./mission-table-3d";
import { CATEGORY_COLOR, CATEGORY_ICON, ORDER, r3, SHORT_LABEL } from "./quest-theme";
import { useQuestStage } from "./quest-world";
import { buzz, play } from "./sound";

const MissionTable3D = dynamic(() => import("./mission-table-3d"), { ssr: false });

const LABELS = ORDER.map((c) => SHORT_LABEL[c]);
const SEG_DEG = (SEG * 180) / Math.PI;
const stagePhoto = photo("reef-chromis");
/** SVG rotation for a physics angle (pointer at the top). */
const svgDeg = (angle: number) => ((angle - Math.PI / 2) * 180) / Math.PI;

function arc(i: number, r = 100, inner = 34) {
  const a0 = ((i * SEG_DEG - 90) * Math.PI) / 180;
  const a1 = (((i + 1) * SEG_DEG - 90) * Math.PI) / 180;
  const p = (a: number, rad: number) => `${r3(rad * Math.cos(a))} ${r3(rad * Math.sin(a))}`;
  return `M${p(a0, inner)} L${p(a0, r)} A${r} ${r} 0 0 1 ${p(a1, r)} L${p(a1, inner)} A${inner} ${inner} 0 0 0 ${p(a0, inner)} Z`;
}

/** Flat wheel: the fallback without WebGL. Driven by the same physics (or still, with reduced motion). */
function FlatWheel({ rotor, flapper }: { rotor: React.RefObject<SVGGElement | null>; flapper: React.RefObject<SVGGElement | null> }) {
  return (
    <div className="relative mx-auto aspect-square h-full max-h-[28rem] max-w-full">
      <svg viewBox="-124 -128 248 252" className="size-full drop-shadow-[0_0_50px_rgba(127,211,220,0.45)]" aria-hidden>
        <circle r="118" fill="#05303d" stroke="#c8a05a" strokeWidth="3" />
        <circle r="110" fill="none" stroke="#4de0d0" strokeOpacity="0.5" strokeWidth="1" />
        <g ref={rotor} transform={`rotate(${r3(svgDeg(restAngle(0)))})`}>
          {ORDER.map((c, i) => {
            const mid = i * SEG_DEG + SEG_DEG / 2;
            const Icon = CATEGORY_ICON[c];
            return (
              <g key={c}>
                <path d={arc(i)} fill={CATEGORY_COLOR[c]} stroke="#05303d" strokeWidth="2" />
                <g transform={`rotate(${mid}) translate(0 -70)`}>
                  <text textAnchor="middle" y="-6" fontSize="8.5" fill="#fff" fontWeight="800" letterSpacing="0.5" style={{ textTransform: "uppercase" }}>
                    {LABELS[i]}
                  </text>
                  <Icon x={-6} y={2} width={12} height={12} color="#fff" strokeWidth={2.2} />
                </g>
              </g>
            );
          })}
          {Array.from({ length: PEGS }, (_, k) => {
            const a = ((k * 360) / PEGS - 90) * (Math.PI / 180);
            return <circle key={k} cx={r3(104 * Math.cos(a))} cy={r3(104 * Math.sin(a))} r={k % 4 === 0 ? 3 : 2} fill="#f3c969" />;
          })}
        </g>
        <circle r="30" fill="#05303d" stroke="#7fd3dc" strokeWidth="2" />
        <g transform="translate(0 -121)">
          <g ref={flapper}>
            <circle r="6" fill="#c8a05a" />
            <path d="M-8 0 L8 0 L0 26 Z" fill="#f3c969" stroke="#94620a" strokeWidth="1" />
          </g>
        </g>
      </svg>
    </div>
  );
}

/** A casino chip per spin: gold while available, hollow once used. */
function SpinTokens({ allowance, left }: { allowance: number; left: number }) {
  return (
    <span className="flex items-center gap-1.5" aria-hidden>
      {Array.from({ length: Math.max(allowance, left) }, (_, i) => {
        const lit = i < left;
        return (
          <motion.svg
            key={i}
            viewBox="-12 -12 24 24"
            className="size-6"
            initial={false}
            animate={{ rotateY: lit ? 0 : 180, opacity: lit ? 1 : 0.4, scale: lit ? 1 : 0.86 }}
            transition={{ type: "spring", stiffness: 160, damping: 14 }}
          >
            <circle r="11" fill={lit ? "#f3c969" : "transparent"} stroke="#f3c969" strokeWidth="1.5" />
            {Array.from({ length: 6 }, (_, k) => (
              <rect key={k} x="-1.5" y="-11" width="3" height="4" fill={lit ? "#05303d" : "#f3c969"} transform={`rotate(${k * 60})`} />
            ))}
            <circle r="5.5" fill="none" stroke={lit ? "#05303d" : "#f3c969"} strokeWidth="1" />
          </motion.svg>
        );
      })}
    </span>
  );
}

const glass =
  "quest-hud relative border border-white/15 bg-water-900/55 p-5 text-white shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)] backdrop-blur-xl before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-[linear-gradient(90deg,transparent,#7fd3dc,transparent)]";

/**
 * The Quest arena: an underwater stage with the mission table in the middle.
 * Press and hold the hub to wind the wheel back, release to launch it. The
 * draw is made on the server; the wheel brakes onto it, the camera dives in
 * and the mission takes over the screen.
 */
export function QuestArena({
  spinsLeft,
  allowance,
  player,
  jackpot,
  extras,
}: {
  spinsLeft: number;
  allowance: number;
  /** Progress panel (level, points). */
  player: ReactNode;
  /** Community Jackpot panel. */
  jackpot: ReactNode;
  /** Extra controls for the bottom bar (sounds, feeling lucky). */
  extras?: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  const webgl = useWebGL();
  const stage = useQuestStage();
  const spin = useRef<SpinState>(createSpin());
  const focus = useRef<ScreenPoint>({ x: 0, y: 0 });
  const section = useRef<HTMLElement>(null);
  const wheelBox = useRef<HTMLDivElement>(null);
  const rotor = useRef<SVGGElement>(null);
  const flapper = useRef<SVGGElement>(null);
  const hub = useRef<HTMLButtonElement>(null);
  const pendingDraw = useRef<Draw | null>(null);
  const timers = useRef<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [draw, setDraw] = useState<Draw | null>(null);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<ScreenPoint>({ x: 0, y: 0 });
  const [, startTransition] = useTransition();

  // Scrolling away sinks the stage: the giant word drifts, the table recedes.
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  // Same markup on server and client; with reduced motion the values just stay put.
  const wordY = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["0%", "60%"]);
  const tableScale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 0.86]);
  const tableOpacity = useTransform(scrollYProgress, [0, 0.9], reduce ? [1, 1] : [1, 0.2]);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // The 3D table reports where its hub is; the real button follows it, but
  // ignores sub-pixel drift so it stays a steady target.
  const hubAt = useRef({ x: -1e4, y: -1e4 });
  const placeHub = useCallback((x: number, y: number) => {
    const el = hub.current;
    const at = hubAt.current;
    if (!el || (Math.abs(x - at.x) < 2 && Math.abs(y - at.y) < 2)) return;
    at.x = x;
    at.y = y;
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
  }, []);

  const showReveal = useCallback(
    (d: Draw) => {
      const box = wheelBox.current?.getBoundingClientRect();
      if (box) setOrigin(webgl ? { x: box.left + focus.current.x, y: box.top + focus.current.y } : { x: box.left + box.width / 2, y: box.top + box.height * 0.12 });
      pendingDraw.current = null;
      setDraw(d);
      setOpen(true);
      setBusy(false);
      stage.setSpinning(false);
      stage.setDrawn(d.mission.code);
      play("win");
    },
    [webgl, stage],
  );

  const onSettled = useRef<(how: "target" | "aborted") => void>(() => {});
  useEffect(() => {
    onSettled.current = (how) => {
      if (how === "aborted") {
        setBusy(false);
        stage.setSpinning(false);
        return;
      }
      const d = pendingDraw.current;
      if (!d) return;
      play("land");
      buzz(14);
      // Hold on the lit segment, let the camera dive, then take over the screen.
      later(() => showReveal(d), webgl ? 1250 : 700);
    };
  });

  // The game loop: one clock for the physics, whichever wheel is drawn.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastPeg = 0;
    let lastCharge = -1;
    const loop = (now: number) => {
      const s = spin.current;
      const ev = stepSpin(s, (now - last) / 1000);
      last = now;
      if (ev.ticks && s.phase !== "idle" && now - lastPeg > 32) {
        play("peg");
        lastPeg = now;
      }
      if (ev.settled) onSettled.current(ev.settled);
      if (s.charge !== lastCharge) {
        hub.current?.style.setProperty("--charge", s.phase === "charging" ? s.charge.toFixed(3) : "0");
        lastCharge = s.phase === "charging" ? s.charge : 0;
      }
      rotor.current?.setAttribute("transform", `rotate(${svgDeg(s.angle).toFixed(2)})`);
      flapper.current?.setAttribute("transform", `rotate(${(s.flapper * 28).toFixed(2)})`);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const canSpin = !busy && spinsLeft > 0;

  const launch = (power?: number) => {
    if (!canSpin) return;
    const s = spin.current;
    setBusy(true);
    setOpen(false);
    stage.setSpinning(true);
    if (reduce) cancelCharge(s);
    else if (releaseSpin(s, power)) {
      play("whoosh");
      buzz(8);
    }
    startTransition(async () => {
      const res = await spinWheelAction({});
      if (!res.ok) {
        abortSpin(s);
        if (reduce) {
          setBusy(false);
          stage.setSpinning(false);
        }
        toast.error(res.error);
        return;
      }
      const chance = res.data.odds.find((o) => o.category === res.data.category)?.probability ?? null;
      const d: Draw = { mission: res.data.mission, category: res.data.category, chance };
      pendingDraw.current = d;
      if (reduce) {
        settleNow(s, res.data.segment);
        showReveal(d);
        return;
      }
      setTarget(s, res.data.segment);
      // Safety net: if frames stall (hidden tab, slow device), land anyway.
      later(() => {
        if (pendingDraw.current !== d) return;
        settleNow(s, res.data.segment);
        showReveal(d);
      }, 11_000);
    });
  };

  const closeReveal = (next: boolean) => {
    setOpen(next);
    // The takeover shrinks back into the wheel, then the table drifts again.
    if (!next) later(() => resetSpin(spin.current), 350);
  };

  // Keyboard users land back on the wheel (or on the draw, once spins run out).
  const reopenButton = useRef<HTMLButtonElement>(null);
  const returnFocus = () => {
    const h = hub.current;
    if (h && !h.disabled) h.focus();
    else reopenButton.current?.focus();
  };

  const reopen = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    setOpen(true);
  };

  const label = busy ? "Spinning…" : spinsLeft > 0 ? `Spin the wheel (${spinsLeft} left today)` : "No spins left today";

  return (
    <section ref={section} id="table" aria-labelledby="quest-title" className="relative scroll-mt-24 overflow-hidden">
      {/* Backdrop: a real reef, tinted into our water, with light shafts and bubbles */}
      <div className="absolute inset-0" aria-hidden>
        <Image src={stagePhoto.file} alt="" fill priority sizes="100vw" className="scale-110 object-cover blur-[2px]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,110,128,0.5)_0%,rgba(8,73,90,0.7)_45%,rgba(8,73,90,0.96)_88%,#08495a_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_52%,rgba(127,211,220,0.3),transparent_70%)]" />
        <div className="quest-caustics absolute inset-0 opacity-40 mix-blend-soft-light" />
        {[-18, -6, 5, 16, 27].map((angle, i) => (
          <span
            key={angle}
            className="quest-ray absolute -top-[20%] h-[95%] w-[9%] origin-top bg-[linear-gradient(180deg,rgba(223,234,241,0.55),transparent_80%)] blur-xl"
            style={{ left: `${18 + i * 15}%`, "--ray-angle": `${angle}deg`, animationDelay: `${i * -1.7}s` } as CSSProperties}
          />
        ))}
        {Array.from({ length: 22 }, (_, i) => (
          <span
            key={i}
            className="quest-bubble absolute bottom-0 rounded-full border border-white/60 bg-white/10"
            style={
              {
                left: `${(i * 37) % 100}%`,
                width: `${4 + ((i * 7) % 10)}px`,
                height: `${4 + ((i * 7) % 10)}px`,
                "--bubble-time": `${9 + ((i * 5) % 9)}s`,
                "--bubble-delay": `${(i * -1.9) % 12}s`,
                "--bubble-drift": `${((i % 5) - 2) * 14}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-8 pb-10 sm:px-6 lg:block lg:h-[max(48rem,calc(100svh-6.5rem))] lg:pt-0 lg:pb-0">
        {/* The giant word sits behind the table, like the word behind the surfer on the landing */}
        <motion.h1
          id="quest-title"
          style={{ y: wordY }}
          className="chapter-word quest-title-glow pointer-events-none relative z-0 text-center text-[clamp(4.2rem,17vw,8rem)] text-white lg:absolute lg:inset-x-0 lg:top-[4.5%] lg:text-[clamp(5rem,8.7vw,9.5rem)] lg:whitespace-nowrap"
        >
          <span className="block lg:inline">Ocean</span> <span className="block lg:inline">Quest</span>
        </motion.h1>

        {/* The mission table */}
        <motion.div
          style={{ scale: tableScale, opacity: tableOpacity }}
          className="relative z-10 -mt-6 h-100 sm:h-120 lg:absolute lg:inset-x-0 lg:top-[11%] lg:bottom-[9%] lg:mt-0 lg:h-auto"
        >
          <div ref={wheelBox} role="img" aria-label="Mission Wheel with five mission categories" className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(180deg,transparent_0%,#000_20%)]">
            {webgl ? (
              <MissionTable3D labels={LABELS} spin={spin} focusRef={focus} onHubMove={placeHub} />
            ) : (
              <div className="flex h-full items-center justify-center py-4">
                <FlatWheel rotor={rotor} flapper={flapper} />
              </div>
            )}
          </div>
          <button
            ref={hub}
            type="button"
            onPointerDown={(e) => {
              if (e.button !== 0 || !canSpin || reduce) return;
              if (!beginCharge(spin.current)) return;
              play("tick");
              // Released outside the hub (no click follows): unwind instead of staying charged.
              window.addEventListener("pointerup", () => later(() => cancelCharge(spin.current), 150), { once: true });
            }}
            onPointerLeave={(e) => {
              // Touch pointers always "leave" on release, before the click: only a mouse can change its mind.
              if (e.pointerType === "mouse") cancelCharge(spin.current);
            }}
            onPointerCancel={() => cancelCharge(spin.current)}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
              const s = spin.current;
              // A real hold uses its charge; a tap, a click or the keyboard spin at a medium strength.
              launch(s.phase === "charging" && s.elapsed > 0.18 ? undefined : 0.6);
            }}
            disabled={!canSpin}
            aria-label={label}
            aria-describedby="spin-hint"
            className={cn(
              "quest-hub group absolute z-20 grid size-24 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full border-2 border-teal-300 bg-[radial-gradient(circle_at_50%_30%,#0e6f80,#05303d_75%)] text-white shadow-[0_0_34px_rgba(127,211,220,0.75),inset_0_0_18px_rgba(127,211,220,0.45)] transition-[transform,box-shadow,opacity] duration-300 select-none hover:shadow-[0_0_54px_rgba(127,211,220,0.95),inset_0_0_18px_rgba(127,211,220,0.6)] focus-visible:outline-offset-4 active:scale-95 disabled:cursor-not-allowed sm:size-28",
              webgl ? "top-[62%] left-1/2" : "top-1/2 left-1/2",
              busy ? "scale-90 opacity-0" : canSpin ? "quest-hub-ready" : "opacity-75",
            )}
          >
            {/* Charge ring fills while held */}
            <svg viewBox="-50 -50 100 100" className="absolute -inset-2 size-[calc(100%+1rem)] -rotate-90" aria-hidden>
              <circle r="46" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
              <circle r="46" fill="none" stroke="#f3c969" strokeWidth="3.5" strokeLinecap="round" pathLength={100} className="quest-charge-ring" />
            </svg>
            <span className="flex flex-col items-center leading-none" aria-hidden>
              <span className="chapter-word text-2xl">{spinsLeft > 0 ? "Spin" : "Done"}</span>
              {spinsLeft > 0 && <span className="mt-1.5 font-mono text-[9px] tracking-[0.25em] text-teal-300 uppercase motion-reduce:hidden">Hold</span>}
            </span>
          </button>
        </motion.div>

        {/* Spins, hint and the latest draw */}
        <div className="relative z-30 -mt-2 flex flex-col items-center gap-3 lg:absolute lg:inset-x-0 lg:bottom-20 lg:mt-0">
          {draw && !open && !busy && (
            <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex max-w-[92vw] items-center gap-3 border border-gold-300/60 bg-water-900/80 py-1.5 pr-1.5 pl-4 shadow-[0_0_30px_rgba(243,201,105,0.3)] backdrop-blur-md">
              <span className="min-w-0 truncate text-sm">
                <span className="label-caps mr-2 text-gold-300">Latest draw</span>
                <span className="font-mono font-extrabold">{draw.mission.title}</span>
              </span>
              <button ref={reopenButton} type="button" onClick={(e) => reopen(e.currentTarget)} className="label-caps flex shrink-0 items-center gap-1.5 bg-gold-300 px-3 py-2 text-ink transition-colors hover:bg-white">
                <Maximize2 className="size-3.5" aria-hidden /> Open
              </button>
            </motion.div>
          )}
          <p className="flex items-center gap-3 border border-white/20 bg-water-900/60 px-4 py-2 backdrop-blur-md">
            <SpinTokens allowance={allowance} left={spinsLeft} />
            <span className="label-caps text-white">{spinsLeft > 0 ? `${spinsLeft} spin${spinsLeft > 1 ? "s" : ""} left today` : "Come back tomorrow for a new spin"}</span>
          </p>
          <p id="spin-hint" className="max-w-md text-center text-xs text-white [text-shadow:0_1px_10px_rgba(5,48,61,0.95)]">
            {spinsLeft > 0 && (
              <span className="motion-reduce:hidden">
                <span className="hidden sm:inline">Press and hold the hub to charge, release to spin.</span>
                <span className="sm:hidden">Hold the hub to charge, release to spin.</span>{" "}
              </span>
            )}
            Free to play: nothing to bet, nothing to lose — every spin lands on a mission.
          </p>
        </div>

        {/* Side panels clear the site's fixed shortcut rail (left) and the depth gauge (right) */}
        <div className={cn("relative z-20 lg:absolute lg:top-[31%] lg:left-6 lg:w-76 xl:left-14", glass)}>{player}</div>
        <div className={cn("relative z-20 lg:absolute lg:top-[31%] lg:right-6 lg:w-76 xl:right-14", glass)}>{jackpot}</div>

        {/* Bottom corners */}
        <div className="relative z-30 flex flex-wrap items-center justify-between gap-4 lg:pointer-events-none lg:absolute lg:inset-x-6 lg:bottom-6 [&>*]:lg:pointer-events-auto">
          <a href="#quest-deeper" className="label-caps group flex items-center gap-2 border border-white/25 bg-water-900/50 px-4 py-2.5 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-ink">
            Dive deeper <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" aria-hidden />
          </a>
          <div className="on-dark flex flex-wrap items-center justify-end gap-2">
            {extras}
            <HowItWorks />
          </div>
        </div>
      </div>

      <MissionReveal draw={draw} open={open} origin={origin} spinsLeft={spinsLeft} onOpenChange={closeReveal} onCloseFocus={returnFocus} />
    </section>
  );
}

function HowItWorks() {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="label-caps flex items-center gap-2 border border-white/25 bg-water-900/50 px-4 py-2.5 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-ink">
        <HelpCircle className="size-4" aria-hidden /> How it works
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-water-900/70 backdrop-blur-sm" />
        <Dialog.Content className="quest-hud fixed top-1/2 left-1/2 z-50 w-[min(36rem,92vw)] -translate-x-1/2 -translate-y-1/2 border border-white/15 bg-water-900/95 p-7 text-white shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="chapter-word text-4xl">How it works</Dialog.Title>
            <Dialog.Close className="p-2 transition-colors hover:bg-white hover:text-ink" aria-label="Close">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-2 text-sm text-white/85">A casino-inspired game with no money and no bets: every draw is a way to learn or act for the ocean.</Dialog.Description>
          <ol className="mt-5 flex flex-col gap-4 text-sm">
            {[
              ["Spin the wheel", "A few free spins a day. Hold the hub to charge, release to spin. Your odds are shown and favour the areas you explored least; the draw is made on the server."],
              ["Do the mission for real", "Missions complete automatically when you really do the action — confirmations by others count, ticking a box does not."],
              ["Flip three Mystery Cards", "Each day you get a hand of curated, sourced cards: ocean science, safety and gear knowledge."],
              ["Fill the Community Jackpot", "Validated points from everyone unlock shared features. No points are ever lost."],
            ].map(([title, body], i) => (
              <li key={title} className="flex gap-4 border-t border-white/15 pt-4">
                <span className="chapter-word w-8 text-3xl text-gold-300">{i + 1}</span>
                <span>
                  <span className="block font-mono font-extrabold">{title}</span>
                  <span className="mt-1 block text-white/80">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
