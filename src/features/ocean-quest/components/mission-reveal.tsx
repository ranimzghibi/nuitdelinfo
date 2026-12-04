"use client";

import { ArrowRight, Footprints, Sparkles, Target, Trophy, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { photo } from "@/config/media";
import { CATEGORY_LABEL, type MissionCategory, type MissionDef } from "@/features/gamification/domain/activity";
import { cn } from "@/lib/utils";
import { Burst, type BurstHandle } from "./burst";
import { CATEGORY_COLOR, CATEGORY_GLOW, CATEGORY_ICON, CATEGORY_PHOTO, destinationLabel, SHORT_LABEL } from "./quest-theme";

export type Draw = {
  mission: MissionDef;
  category: MissionCategory;
  /** Probability the draw gave this category (shown, never hidden). */
  chance: number | null;
};

const EASE = [0.16, 1, 0.3, 1] as const;

/** A gold casino chip that spins in and counts up to the reward. */
function RewardChip({ points, color, delay }: { points: number; color: string; delay: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? points : 0);
  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    const start = performance.now() + delay * 1000;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 900));
      setShown(Math.round(points * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [points, delay, reduce]);
  return (
    <motion.div
      className="relative mx-auto aspect-square w-[min(19rem,42vw)] perspective-[900px] lg:w-[min(19rem,62vw)]"
      initial={reduce ? false : { scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay, type: "spring", stiffness: 120, damping: 14 }}
    >
      {/* Halo */}
      <div className="absolute inset-[-30%] rounded-full bg-[radial-gradient(circle,rgba(243,201,105,0.45),transparent_62%)] blur-xl" aria-hidden />
      <motion.div
        className="relative size-full transform-3d"
        initial={reduce ? false : { rotateY: 720 }}
        animate={{ rotateY: 0 }}
        transition={{ delay, duration: 1.6, ease: EASE }}
      >
        <svg viewBox="-100 -100 200 200" className="quest-chip-float size-full drop-shadow-[0_18px_40px_rgba(0,0,0,0.55)]" aria-hidden>
          <defs>
            <radialGradient id="chip-face" cx="35%" cy="30%" r="80%">
              <stop offset="0" stopColor="#fff3cf" />
              <stop offset="0.45" stopColor="#f3c969" />
              <stop offset="1" stopColor="#94620a" />
            </radialGradient>
          </defs>
          <circle r="96" fill="url(#chip-face)" />
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x="-9" y="-97" width="18" height="24" fill={i % 2 ? "#ffffff" : color} transform={`rotate(${i * 45})`} />
          ))}
          <circle r="70" fill="#05303d" stroke="#f3c969" strokeWidth="3" />
          <circle r="62" fill="none" stroke="#f3c969" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="3 6" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="chapter-word text-[clamp(3rem,9vw,5.4rem)] leading-none text-gold-300 tabular-nums drop-shadow-[0_0_18px_rgba(243,201,105,0.6)]">+{shown}</span>
          <span className="label-caps mt-1 text-white">points</span>
        </div>
      </motion.div>
    </motion.div>
  );
}

/**
 * Full-screen mission reveal: the drawn mission takes over the screen from
 * the wheel's pointer, with what to do, where, and what it earns.
 */
export function MissionReveal({
  draw,
  open,
  origin,
  spinsLeft,
  onOpenChange,
  onCloseFocus,
}: {
  draw: Draw | null;
  open: boolean;
  /** Viewport point the takeover grows from (the winning segment). */
  origin: { x: number; y: number };
  spinsLeft: number;
  onOpenChange: (open: boolean) => void;
  /** Where focus goes when the takeover closes (the spin button was disabled while spinning). */
  onCloseFocus?: () => void;
}) {
  const reduce = useReducedMotion();
  const burst = useRef<BurstHandle>(null);
  // Only ever rendered open in the browser, after a spin.
  const radius = typeof window === "undefined" ? 2400 : Math.ceil(Math.hypot(window.innerWidth, window.innerHeight)) + 40;

  useEffect(() => {
    if (!open || reduce) return;
    const id = window.setTimeout(() => burst.current?.fire(0.5, 0.45, { count: 70, power: 1.4 }), 650);
    return () => window.clearTimeout(id);
  }, [open, reduce]);

  const mission = draw?.mission;
  const category = draw?.category;
  const Icon = category ? CATEGORY_ICON[category] : Target;
  const color = category ? CATEGORY_COLOR[category] : "#1592a6";
  const glow = category ? CATEGORY_GLOW[category] : "#7fd3dc";
  const words = mission?.title.split(" ") ?? [];
  const samePage = mission?.href.startsWith("/quest#");

  const at = `${Math.round(origin.x)}px ${Math.round(origin.y)}px`;
  const stagger = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.55 + i * 0.09, duration: 0.8, ease: EASE } });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && mission && category && (
          <Dialog.Portal forceMount>
            <Dialog.Content
              forceMount
              asChild
              aria-describedby="reveal-description"
              onCloseAutoFocus={(e) => {
                if (!onCloseFocus) return;
                e.preventDefault();
                onCloseFocus();
              }}
            >
              <motion.div
                data-lenis-prevent
                className="fixed inset-0 z-65 overflow-y-auto bg-water-900 text-white outline-none"
                style={{ "--cat": color, "--glow": glow } as CSSProperties}
                initial={reduce ? { opacity: 0 } : { clipPath: `circle(0px at ${at})` }}
                animate={reduce ? { opacity: 1 } : { clipPath: `circle(${radius}px at ${at})` }}
                exit={reduce ? { opacity: 0 } : { clipPath: `circle(0px at ${at})`, transition: { duration: 0.6, ease: [0.7, 0, 0.84, 0] } }}
                transition={{ duration: reduce ? 0.2 : 1.05, ease: [0.76, 0, 0.24, 1] }}
              >
                {/* Backdrop: the category's photo settling, tinted into its colour, with rays and bubbles */}
                <div className="pointer-events-none fixed inset-0" aria-hidden>
                  <motion.div className="absolute inset-0" initial={reduce ? false : { scale: 1.25 }} animate={{ scale: 1.04 }} transition={{ duration: 6, ease: "easeOut" }}>
                    <Image src={photo(CATEGORY_PHOTO[category]).file} alt="" fill sizes="100vw" className="object-cover" priority />
                  </motion.div>
                  <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(5,48,61,0.97)_0%,rgba(5,48,61,0.88)_42%,color-mix(in_srgb,var(--cat)_55%,transparent)_100%)]" />
                  <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_72%_45%,color-mix(in_srgb,var(--glow)_30%,transparent),transparent_70%)]" />
                  <div className="quest-rays absolute top-[45%] left-[72%] size-[150vmax] -translate-x-1/2 -translate-y-1/2 opacity-40" />
                  <p className="chapter-word quest-marquee absolute bottom-[-0.08em] left-0 text-[24vw] whitespace-nowrap text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.14)]">
                    {SHORT_LABEL[category]} · {SHORT_LABEL[category]} · {SHORT_LABEL[category]} ·
                  </p>
                  <Burst ref={burst} ambient={!reduce} />
                </div>

                <Dialog.Close className="fixed top-5 right-5 z-10 grid size-12 place-items-center border border-white/40 bg-water-900/60 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-ink" aria-label="Close the mission">
                  <X className="size-5" />
                </Dialog.Close>

                <div className="relative mx-auto grid min-h-full max-w-7xl items-center gap-6 px-5 pt-16 pb-10 sm:px-8 sm:py-20 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
                  <div className="order-2 lg:order-1">
                    <motion.p {...stagger(0)} className="label-caps flex items-center gap-2 text-gold-300">
                      <Sparkles className="size-4" aria-hidden />
                      Jackpot! New mission
                    </motion.p>
                    <motion.p {...stagger(1)} className="mt-5 inline-flex items-center gap-3 border border-white/25 bg-white/5 py-1.5 pr-4 pl-1.5 backdrop-blur-sm">
                      <span className="grid size-8 place-items-center" style={{ background: color }} aria-hidden>
                        <Icon className="size-4 text-white" />
                      </span>
                      <span className="label-caps text-white">{CATEGORY_LABEL[category]}</span>
                    </motion.p>

                    <Dialog.Title className={cn("chapter-word mt-6 text-white", mission.title.length > 20 ? "text-[clamp(2.5rem,5.4vw,5rem)]" : "text-[clamp(2.9rem,7vw,6.4rem)]")}>
                      {words.map((w, i) => (
                        <Fragment key={i}>
                          <span className="inline-block overflow-hidden pt-[0.06em] align-top">
                            <motion.span
                              className="inline-block"
                              initial={reduce ? false : { y: "110%", rotate: 6 }}
                              animate={{ y: "0%", rotate: 0 }}
                              transition={{ delay: 0.7 + i * 0.08, duration: 0.9, ease: EASE }}
                            >
                              {w}
                            </motion.span>
                          </span>
                          {i < words.length - 1 && " "}
                        </Fragment>
                      ))}
                    </Dialog.Title>

                    <motion.p {...stagger(4)} id="reveal-description" className="mt-6 max-w-xl text-lg text-white/90">
                      {mission.description}
                    </motion.p>

                    <motion.ol {...stagger(5)} className="mt-8 grid max-w-2xl grid-cols-3 gap-px bg-white/15" aria-label="How to complete it">
                      {[
                        { icon: Footprints, title: "Go", body: destinationLabel(mission.href) },
                        { icon: Target, title: "Do it for real", body: "Typing a checkbox doesn't count" },
                        { icon: Trophy, title: `+${mission.points} pts`, body: "Added when it completes, automatically" },
                      ].map((step, i) => (
                        <li key={step.title} className="bg-water-900/75 p-3 backdrop-blur-sm sm:p-4">
                          <p className="flex items-center gap-2 font-mono text-[11px] text-teal-300">
                            0{i + 1}
                            <step.icon className="size-3.5" aria-hidden />
                          </p>
                          <p className="mt-2 font-mono text-sm font-extrabold">{step.title}</p>
                          <p className="mt-1 text-xs text-white/80">{step.body}</p>
                        </li>
                      ))}
                    </motion.ol>

                    <motion.div {...stagger(6)} className="mt-9 flex flex-wrap items-center gap-3">
                      <Link
                        href={mission.href as "/"}
                        onClick={(e) => {
                          if (!samePage) return;
                          // Same page (Mystery Cards): close first, then glide down.
                          e.preventDefault();
                          onOpenChange(false);
                          window.setTimeout(() => document.getElementById(mission.href.split("#")[1])?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }), 650);
                        }}
                        className="group relative inline-flex h-14 items-center gap-3 overflow-hidden bg-gold-300 px-7 text-[0.78rem] font-bold tracking-[0.16em] text-ink uppercase shadow-[0_0_40px_rgba(243,201,105,0.55)] transition-shadow duration-300 hover:shadow-[0_0_70px_rgba(243,201,105,0.85)]"
                      >
                        <span className="quest-sheen absolute inset-0" aria-hidden />
                        <span className="relative">Go · +{mission.points} pts</span>
                        <ArrowRight className="relative size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
                      </Link>
                      <Dialog.Close className="label-caps inline-flex h-14 items-center border border-white/50 px-6 text-white transition-colors hover:bg-white hover:text-ink">Back to the table</Dialog.Close>
                    </motion.div>

                    <motion.p {...stagger(7)} className="mt-6 font-mono text-xs text-white/80">
                      {draw.chance !== null && <>Drawn with {Math.round(draw.chance * 100)}% odds — areas you explored least weigh more · </>}
                      {spinsLeft > 0 ? `${spinsLeft} spin${spinsLeft > 1 ? "s" : ""} left today` : "No spins left today"}
                    </motion.p>
                  </div>

                  <div className="order-1 lg:order-2">
                    <RewardChip points={mission.points} color={color} delay={reduce ? 0 : 0.45} />
                  </div>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
