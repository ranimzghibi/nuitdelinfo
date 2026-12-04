"use client";

import { ArrowRight, ArrowUp, Check, Radio } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { photo } from "@/config/media";
import { CATEGORY_LABEL, type MissionCategory } from "@/features/gamification/domain/activity";
import { cn } from "@/lib/utils";
import type { TableCard } from "../domain/table-cards";
import { CATEGORY_COLOR, CATEGORY_GLOW, CATEGORY_ICON, CATEGORY_PHOTO, ORDER, r3, SHORT_LABEL } from "./quest-theme";
import { useQuestStage } from "./quest-world";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ */
/* The hand: missions on the table, fanned like cards                   */
/* ------------------------------------------------------------------ */

export function MissionHand({ cards }: { cards: TableCard[] }) {
  const { drawn, spinning } = useQuestStage();
  const reduce = useReducedMotion();
  // While the wheel spins the server has already answered: keep the previous
  // hand on the table so the new mission is not spoiled before it lands.
  const [shown, setShown] = useState(cards);
  if (!spinning && shown !== cards) setShown(cards);
  const n = shown.length;

  if (n === 0) return null;
  return (
    <ul aria-label="Missions on the table" className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pt-6 pb-10 sm:-mx-6 sm:px-6 lg:mx-0 lg:justify-center lg:gap-0 lg:overflow-visible lg:px-0">
      {shown.map((card, i) => {
        const offset = i - (n - 1) / 2;
        const lit = drawn === card.code && !spinning;
        return (
          <motion.li
            key={card.code}
            className={cn("relative shrink-0 snap-center hover:z-20 focus-within:z-20 lg:-mx-2", lit ? "z-10" : "z-0")}
            initial={reduce ? false : { opacity: 0, y: 80, rotate: offset * 6 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.9, delay: i * 0.08, ease: EASE }}
          >
            <div className="quest-fan" style={{ "--fan-r": `${offset * 5}deg`, "--fan-y": `${Math.abs(offset) ** 2 * 9}px` } as CSSProperties}>
              <MissionCard card={card} lit={lit} />
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}

function MissionCard({ card, lit }: { card: TableCard; lit: boolean }) {
  const Icon = CATEGORY_ICON[card.category];
  const glow = CATEGORY_GLOW[card.category];
  return (
    <Link
      href={card.href as "/"}
      className={cn(
        "group relative flex aspect-[3/4.1] w-56 flex-col overflow-hidden border bg-water-900 text-white transition-[box-shadow,border-color] duration-500",
        lit ? "border-gold-300 shadow-[0_0_60px_rgba(243,201,105,0.6)]" : "border-white/20 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.85)] hover:border-teal-300/80 hover:shadow-[0_0_50px_rgba(127,211,220,0.45)]",
      )}
      style={{ "--glow": glow } as CSSProperties}
    >
      <span className="relative block h-[56%] overflow-hidden">
        <Image src={photo(CATEGORY_PHOTO[card.category]).file} alt="" fill sizes="240px" className="object-cover transition-transform duration-700 group-hover:scale-110" />
        <span className="absolute inset-0 mix-blend-color" style={{ background: CATEGORY_COLOR[card.category] }} aria-hidden />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,48,61,0.1)_30%,#05303d_100%)]" aria-hidden />
        <span className="quest-foil absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden />
        <span className="absolute top-3 right-3 grid size-10 place-items-center border border-white/70 shadow-[0_0_18px_var(--glow)]" style={{ background: CATEGORY_COLOR[card.category] }} aria-hidden>
          <Icon className="size-5" />
        </span>
        <span className="label-caps absolute top-3 left-3 flex items-center gap-1.5 bg-water-900/80 px-2 py-1 text-[0.58rem] text-white backdrop-blur-sm">
          {lit ? (
            <span className="text-gold-300">Just drawn</span>
          ) : card.state === "active" ? (
            <>
              <span className="quest-beacon size-1.5 rounded-full bg-gold-300" aria-hidden /> Your mission
            </>
          ) : (
            "Suggested"
          )}
        </span>
      </span>
      <span className="flex flex-1 flex-col p-4">
        <span className="label-caps text-[0.58rem]" style={{ color: glow }}>
          {CATEGORY_LABEL[card.category]}
        </span>
        <span className="mt-1.5 font-mono text-[0.95rem] leading-snug font-extrabold">{card.title}</span>
        <span className="mt-auto flex items-center justify-between pt-3">
          <span className="label-caps text-gold-300">+{card.points} pts</span>
          <span className="label-caps flex items-center gap-1 text-white/85 transition-colors group-hover:text-white">
            Go <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </span>
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Logbook: every mission drawn, active first                           */
/* ------------------------------------------------------------------ */

type LogEntry = { id: string; status: string; title: string; description: string; category: MissionCategory; points: number; href: string };

export function MissionLog({ missions }: { missions: LogEntry[] }) {
  const reduce = useReducedMotion();
  if (missions.length === 0) {
    return (
      <div className="quest-hud relative border border-dashed border-white/25 bg-water-900/40 p-8 text-center">
        <p className="font-mono font-extrabold">No missions yet</p>
        <p className="mt-1 text-sm text-white/80">Spin the wheel to draw your first one.</p>
        <a href="#table" className="label-caps mt-4 inline-flex items-center gap-2 text-teal-300 hover:text-white">
          <ArrowUp className="size-4" aria-hidden /> Back to the wheel
        </a>
      </div>
    );
  }
  return (
    <ol className="relative flex flex-col gap-3 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-[linear-gradient(180deg,#f3c969,rgba(127,211,220,0.5),transparent)]">
      {missions.map((m, i) => {
        const done = m.status === "completed";
        const Icon = CATEGORY_ICON[m.category];
        return (
          <motion.li
            key={m.id}
            className="relative pl-12"
            initial={reduce ? false : { opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-5% 0px" }}
            transition={{ duration: 0.7, delay: Math.min(i, 6) * 0.06, ease: EASE }}
          >
            <span
              className={cn("absolute top-3 left-0 grid size-8 place-items-center border", done ? "border-teal-300/60 bg-water-900 text-teal-300" : "border-gold-300 bg-gold-300 text-ink shadow-[0_0_18px_rgba(243,201,105,0.6)]")}
              aria-label={done ? "Completed" : "Active"}
              role="img"
            >
              {done ? <Check className="size-4" /> : <Radio className="size-4" />}
            </span>
            <div className={cn("flex items-start gap-4 border p-4 transition-colors", done ? "border-white/10 bg-white/[0.03]" : "border-gold-300/40 bg-gold-300/[0.07] hover:border-gold-300/80")}>
              <div className="min-w-0 flex-1">
                <p className={cn("font-mono font-extrabold", done && "text-white/85")}>{m.title}</p>
                <p className="mt-0.5 text-xs text-white/80">{m.description}</p>
                <p className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="label-caps inline-flex items-center gap-1.5 border border-white/20 px-2 py-0.5 text-[0.6rem] text-white/90">
                    <Icon className="size-3" style={{ color: CATEGORY_GLOW[m.category] }} aria-hidden />
                    {CATEGORY_LABEL[m.category]}
                  </span>
                  <span className={cn("label-caps px-2 py-0.5 text-[0.6rem]", done ? "bg-teal-300/15 text-teal-300" : "bg-gold-300/20 text-gold-300")}>{done ? `+${m.points} pts earned` : `+${m.points} pts`}</span>
                </p>
              </div>
              {!done && (
                <Link href={m.href as "/"} className="label-caps group flex shrink-0 items-center gap-1 text-gold-300 hover:text-white">
                  Go <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Odds sonar: the wheel again, each slice as far as its odds reach     */
/* ------------------------------------------------------------------ */

const SEG_DEG = 360 / ORDER.length;

function wedge(i: number, r: number) {
  const a0 = ((i * SEG_DEG - 90 + 1.5) * Math.PI) / 180;
  const a1 = (((i + 1) * SEG_DEG - 90 - 1.5) * Math.PI) / 180;
  return `M0 0 L${r3(r * Math.cos(a0))} ${r3(r * Math.sin(a0))} A${r3(r)} ${r3(r)} 0 0 1 ${r3(r * Math.cos(a1))} ${r3(r * Math.sin(a1))} Z`;
}

export function OddsSonar({ odds }: { odds: Array<{ category: MissionCategory; probability: number }> }) {
  const reduce = useReducedMotion();
  const max = Math.max(0.0001, ...odds.map((o) => o.probability));
  const byCategory = new Map(odds.map((o) => [o.category, o.probability]));
  return (
    <div className="grid items-center gap-8 sm:grid-cols-[minmax(0,15rem)_1fr]">
      <motion.div
        className="relative mx-auto aspect-square w-full max-w-[15rem]"
        initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: -40 }}
        whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
        viewport={{ once: true, margin: "-10% 0px" }}
        transition={{ duration: 1.2, ease: EASE }}
        aria-hidden
      >
        <div className="quest-sonar absolute inset-[4%] rounded-full" />
        <svg viewBox="-110 -110 220 220" className="relative size-full overflow-visible">
          {[25, 50, 75, 100].map((r) => (
            <circle key={r} r={r} fill="none" stroke="rgba(255,255,255,0.14)" strokeDasharray={r === 100 ? undefined : "2 4"} />
          ))}
          {ORDER.map((c, i) => {
            const p = byCategory.get(c) ?? 0;
            // Area-true: the radius grows with the square root of the odds.
            const r = p > 0 ? 22 + 78 * Math.sqrt(p / max) : 0;
            const mid = ((i * SEG_DEG + SEG_DEG / 2 - 90) * Math.PI) / 180;
            return (
              <g key={c}>
                {r > 0 && <path d={wedge(i, r)} fill={CATEGORY_COLOR[c]} fillOpacity="0.78" stroke={CATEGORY_GLOW[c]} strokeWidth="1" />}
                <text x={r3(Math.cos(mid) * (Math.max(r, 30) + 11))} y={r3(Math.sin(mid) * (Math.max(r, 30) + 11) + 3)} textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" fontFamily="var(--font-jetbrains), monospace">
                  {Math.round(p * 100)}%
                </text>
              </g>
            );
          })}
          <circle r="5" fill="#f3c969" />
        </svg>
      </motion.div>

      <table className="w-full text-sm">
        <caption className="mb-3 text-left text-xs text-white/80">Your odds (personalised: areas you explored least weigh more)</caption>
        <tbody>
          {odds.map((o, i) => {
            const Icon = CATEGORY_ICON[o.category];
            return (
              <tr key={o.category} className="border-t border-white/10">
                <th scope="row" className="py-2.5 text-left font-normal">
                  <span className="inline-flex items-center gap-2">
                    <span className="grid size-6 place-items-center" style={{ background: CATEGORY_COLOR[o.category] }} aria-hidden>
                      <Icon className="size-3.5" />
                    </span>
                    {SHORT_LABEL[o.category]}
                  </span>
                </th>
                <td className="py-2.5 text-right font-mono tabular-nums">
                  <span className="mr-3 inline-block h-1.5 w-20 overflow-hidden bg-white/10 align-middle sm:w-28" aria-hidden>
                    <motion.span
                      className="block h-full origin-left"
                      style={{ background: CATEGORY_GLOW[o.category], width: `${o.probability * 100}%` }}
                      initial={reduce ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.2 + i * 0.08, ease: EASE }}
                    />
                  </span>
                  {(o.probability * 100).toFixed(0)}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
