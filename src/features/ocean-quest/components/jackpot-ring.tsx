"use client";

import { Coins, Lock, Unlock } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { CountUp } from "@/components/shared/motion/scroll-choreography";
import { cn } from "@/lib/utils";
import { JACKPOT_TIERS, type JackpotState } from "../domain/jackpot";
import { r3 } from "./quest-theme";
import { ZoneHeading } from "./quest-world";

const R = 92;
const MAX = JACKPOT_TIERS[JACKPOT_TIERS.length - 1].points;

function polar(fraction: number, radius: number) {
  const a = fraction * Math.PI * 2 - Math.PI / 2;
  return { x: r3(Math.cos(a) * radius), y: r3(Math.sin(a) * radius) };
}

/** A gentle wave across the tank, repeated so it can scroll seamlessly. */
function wavePath(level: number) {
  let d = `M-240 ${r3(level)}`;
  for (let x = -240; x < 240; x += 40) d += ` q10 -6 20 0 t20 0`;
  return `${d} L240 120 L-240 120 Z`;
}

/**
 * Community Jackpot as an illuminated tank: validated points from everyone
 * fill it, milestones light up when reached. Non-monetary unlocks only.
 */
export function JackpotRing({ state }: { state: JackpotState }) {
  const reduce = useReducedMotion();
  const pct = Math.min(1, state.total / MAX);
  const level = 78 - 156 * pct;
  return (
    <section aria-labelledby="jackpot-heading" className="relative">
      <ZoneHeading id="jackpot-heading" zone={2} kicker="Shared pot · no money" title="Ocean Community Jackpot">
        Every validated action by anyone fills the pot. No money involved — unlocks are shared features.
      </ZoneHeading>

      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <div
          className="relative mx-auto aspect-square w-full max-w-[26rem]"
          role="progressbar"
          aria-label="Community Jackpot"
          aria-valuemin={0}
          aria-valuemax={MAX}
          aria-valuenow={state.total}
        >
          <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(127,211,220,0.2),transparent_68%)] blur-2xl" aria-hidden />
          <svg viewBox="-125 -125 250 250" className="relative size-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id="jackpot-arc" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#7fd3dc" />
                <stop offset="0.6" stopColor="#2bb5a7" />
                <stop offset="1" stopColor="#f3c969" />
              </linearGradient>
              <linearGradient id="jackpot-water" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#2bb5a7" stopOpacity="0.75" />
                <stop offset="1" stopColor="#0c6e80" stopOpacity="0.35" />
              </linearGradient>
              <clipPath id="jackpot-tank">
                <circle r="78" />
              </clipPath>
            </defs>
            <circle r="116" fill="none" stroke="#f3c969" strokeOpacity="0.4" strokeWidth="0.8" strokeDasharray="1.5 6" className="origin-center animate-[spin_60s_linear_infinite] [transform-box:fill-box] motion-reduce:animate-none" />
            {Array.from({ length: 60 }, (_, i) => {
              const p = polar(i / 60, 106);
              const q = polar(i / 60, i % 5 === 0 ? 100 : 103);
              return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#ffffff" strokeOpacity={i % 5 === 0 ? 0.45 : 0.18} strokeWidth="0.8" />;
            })}
            {/* The tank: water at the real level */}
            <circle r="78" fill="rgba(5,48,61,0.7)" stroke="rgba(127,211,220,0.3)" />
            <g clipPath="url(#jackpot-tank)">
              <g className="quest-wave">
                <path d={wavePath(level)} fill="url(#jackpot-water)" />
              </g>
              <g className="quest-wave quest-wave-slow" opacity="0.5">
                <path d={wavePath(level + 3)} fill="#7fd3dc" fillOpacity="0.25" />
              </g>
            </g>
            <circle r={R} fill="none" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="10" />
            <g transform="rotate(-90)">
              <motion.circle
                r={R}
                fill="none"
                stroke="url(#jackpot-arc)"
                strokeWidth="10"
                strokeLinecap="round"
                style={{ filter: "drop-shadow(0 0 8px rgba(127,211,220,0.8))" }}
                initial={reduce ? false : { pathLength: 0 }}
                whileInView={{ pathLength: Math.max(pct, 0.002) }}
                viewport={{ once: true }}
                transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
              />
            </g>
            {JACKPOT_TIERS.map((t, i) => {
              const reached = i < state.reached;
              const f = t.points / MAX;
              const node = polar(f, R);
              const label = polar(f, 121);
              return (
                <g key={t.points}>
                  {reached && <circle cx={node.x} cy={node.y} r="12" fill="#f3c969" opacity="0.25" className="quest-node-pulse" />}
                  <rect
                    x={node.x - 6}
                    y={node.y - 6}
                    width="12"
                    height="12"
                    transform={`rotate(45 ${node.x} ${node.y})`}
                    fill={reached ? "#f3c969" : "#05303d"}
                    stroke={reached ? "#fff3cf" : "#7fd3dc"}
                    strokeOpacity={reached ? 1 : 0.7}
                    strokeWidth="1.5"
                    style={reached ? { filter: "drop-shadow(0 0 6px #f3c969)" } : undefined}
                  />
                  <text x={f === 1 ? -8 : label.x} y={label.y + 3} textAnchor={f === 1 || f > 0.55 ? "end" : f < 0.45 ? "start" : "middle"} fontSize="8" fontFamily="var(--font-jetbrains), monospace" fill={reached ? "#f3c969" : "#bfe9f1"}>
                    {t.points >= 1000 ? `${t.points / 1000}k` : t.points}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <Coins className="size-6 text-gold-300" aria-hidden />
            <CountUp value={state.total} className="chapter-word mt-1 text-6xl text-gold-300 tabular-nums drop-shadow-[0_0_20px_rgba(243,201,105,0.45)] sm:text-7xl" />
            <p className="font-mono text-[10px] tracking-[0.25em] text-white/85 uppercase">of {MAX.toLocaleString("en-GB")} pts</p>
          </div>
        </div>

        <ol className="relative flex flex-col gap-3 before:absolute before:top-4 before:bottom-4 before:left-[0.7rem] before:w-px before:bg-white/15">
          {JACKPOT_TIERS.map((t, i) => {
            const reached = i < state.reached;
            const next = i === state.reached;
            return (
              <motion.li
                key={t.points}
                className="relative pl-10"
                initial={reduce ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-5% 0px" }}
                transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <span
                  className={cn(
                    "absolute top-4 left-[0.2rem] size-4 rotate-45 border",
                    reached ? "border-[#fff3cf] bg-gold-300 shadow-[0_0_14px_rgba(243,201,105,0.9)]" : next ? "border-teal-300 bg-water-900 shadow-[0_0_14px_rgba(127,211,220,0.8)]" : "border-white/40 bg-water-900",
                  )}
                  aria-hidden
                />
                <div className={cn("border p-4 text-sm transition-colors", reached ? "border-gold-300/50 bg-gold-300/10" : next ? "border-teal-300/60 bg-teal-300/[0.07]" : "border-white/10 bg-white/[0.03]")}>
                  <p className="flex items-center gap-2 font-mono font-extrabold">
                    {reached ? <Unlock className="size-4 text-gold-300" aria-hidden /> : <Lock className="size-4 text-white/70" aria-hidden />}
                    {t.points.toLocaleString("en-GB")} pts
                    {reached && <span className="label-caps ml-auto text-[0.6rem] text-gold-300">Unlocked</span>}
                    {next && <span className="label-caps ml-auto text-[0.6rem] text-teal-300">Next unlock</span>}
                  </p>
                  <p className={cn("mt-1", reached ? "text-white" : "text-white/80")}>{t.reward}</p>
                  {next && (
                    <div className="mt-3 h-1 bg-white/10" aria-hidden>
                      <motion.div
                        className="h-full origin-left bg-[linear-gradient(90deg,#7fd3dc,#f3c969)] shadow-[0_0_10px_rgba(127,211,220,0.8)]"
                        style={{ width: `${Math.max(2, state.progress * 100)}%` }}
                        initial={reduce ? false : { scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.4, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
