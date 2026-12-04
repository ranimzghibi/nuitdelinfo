"use client";

import { Award, Bot, FileText, FlaskConical, LifeBuoy, Package, type LucideIcon } from "lucide-react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import Image from "next/image";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { toast } from "sonner";
import { photo, type MediaSlot } from "@/config/media";
import { cn } from "@/lib/utils";
import type { Card } from "../domain/deck";
import { flipCardAction } from "../server/actions";
import { Burst, type BurstHandle } from "./burst";
import { r3 } from "./quest-theme";
import { buzz, play } from "./sound";

type KindStyle = { label: string; icon: LucideIcon; from: string; to: string; glow: string; art: MediaSlot[] };

const KIND: Record<Card["kind"], KindStyle> = {
  science: { label: "Ocean science", icon: FlaskConical, from: "#0b6e83", to: "#05324a", glow: "#7fd3dc", art: ["reef-colors", "turtle", "plastic-coral", "aerial-ocean", "reef-chromis"] },
  safety: { label: "Safety tip", icon: LifeBuoy, from: "#b4503a", to: "#4a1a10", glow: "#f59a82", art: ["wave-break", "surfer-wave", "surf-barrel"] },
  gear: { label: "Smart Gear", icon: Package, from: "#24618f", to: "#0b2a42", glow: "#8ec3ef", art: ["sunset-surfers", "lagoon", "tropical-beach"] },
  badge: { label: "Badge hint", icon: Award, from: "#ce8a2e", to: "#4a300a", glow: "#f3c969", art: ["cleanup-volunteers", "cleanup-bags"] },
};

/** Stable pick from a pool (same art for the same card on server and client). */
function pick<T>(pool: T[], id: string): T {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

/* ------------------------------------------------------------------ */
/* Line-art illustrations, one per kind                                 */
/* ------------------------------------------------------------------ */

const NAUTILUS = (() => {
  // A golden-ratio spiral: the nautilus on every card back.
  const pts: string[] = [];
  for (let i = 0; i <= 220; i++) {
    const t = (i / 220) * Math.PI * 5.2;
    const r = 2.2 * Math.exp(0.1763 * t * 1.08);
    pts.push(`${r3(Math.cos(t) * r)},${r3(Math.sin(t) * r)}`);
  }
  const chambers = Array.from({ length: 16 }, (_, k) => {
    const t = ((k + 4) / 20) * Math.PI * 5.2;
    const r = 2.2 * Math.exp(0.1763 * t * 1.08);
    const r2 = 2.2 * Math.exp(0.1763 * (t - Math.PI * 2) * 1.08);
    return `M${r3(Math.cos(t) * r)} ${r3(Math.sin(t) * r)} Q${r3(Math.cos(t - 0.5) * (r + r2) * 0.45)} ${r3(Math.sin(t - 0.5) * (r + r2) * 0.45)} ${r3(Math.cos(t) * r2)} ${r3(Math.sin(t) * r2)}`;
  });
  return { spiral: `M${pts.join(" L")}`, chambers };
})();

function Illustration({ kind }: { kind: Card["kind"] }) {
  const common = { fill: "none", stroke: "#ffffff", strokeWidth: 1.1, vectorEffect: "non-scaling-stroke" as const };
  return (
    <svg viewBox="-60 -60 120 120" className="size-full" aria-hidden>
      {kind === "science" && (
        <g {...common} strokeOpacity="0.75">
          {/* A diatom: phytoplankton, half the oxygen we breathe */}
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse key={i} rx="9" ry="30" transform={`rotate(${i * 15})`} strokeOpacity={i % 2 ? 0.45 : 0.8} />
          ))}
          <circle r="34" strokeDasharray="2 3" />
          <circle r="44" strokeOpacity="0.35" />
          <circle r="5" fill="#ffffff" fillOpacity="0.5" />
        </g>
      )}
      {kind === "safety" && (
        <g {...common} strokeOpacity="0.8">
          <circle r="30" />
          <circle r="16" />
          {[0, 90, 180, 270].map((a) => (
            <path key={a} d="M-6 -30 L6 -30 L6 -16 L-6 -16 Z" transform={`rotate(${a + 45})`} fill="#ffffff" fillOpacity="0.35" />
          ))}
          {[38, 46, 54].map((y) => (
            <path key={y} d={`M-58 ${y - 10} q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0`} strokeOpacity="0.5" />
          ))}
        </g>
      )}
      {kind === "gear" && (
        <g {...common} strokeOpacity="0.7">
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i}>
              <line x1={-60 + i * 15} y1="-60" x2={-60 + i * 15} y2="60" strokeOpacity="0.18" />
              <line x1="-60" y1={-60 + i * 15} x2="60" y2={-60 + i * 15} strokeOpacity="0.18" />
            </g>
          ))}
          <circle r="22" />
          <circle r="8" />
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x="-3.5" y="-29" width="7" height="8" transform={`rotate(${i * 36})`} />
          ))}
          <path d="M-46 38 L46 38 M-46 34 L-46 42 M46 34 L46 42" strokeOpacity="0.6" />
          <path d="M38 -46 L38 26 M34 -46 L42 -46" strokeOpacity="0.6" />
        </g>
      )}
      {kind === "badge" && (
        <g {...common} strokeOpacity="0.8">
          <path d="M-14 18 L-22 52 L-8 44 L0 56 L6 24 M14 18 L22 52 L8 44" strokeOpacity="0.6" />
          <circle r="28" />
          <circle r="22" strokeDasharray="2 3" />
          <path d="M0 -15 L4.4 -4.8 L15.5 -4.8 L6.6 2 L9.9 13 L0 6.4 L-9.9 13 L-6.6 2 L-15.5 -4.8 L-4.4 -4.8 Z" fill="#ffffff" fillOpacity="0.35" />
        </g>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* A collectible card                                                    */
/* ------------------------------------------------------------------ */

type Stage = "sealed" | "lift" | "open";

const flip: Variants = {
  sealed: { rotateY: 0, rotateZ: 0, scale: 1, z: 0 },
  lift: { rotateY: -12, rotateZ: [0, -2.5, 2.5, -1.5, 0], scale: 1.07, z: 70, transition: { duration: 0.4, ease: "easeOut" } },
  open: { rotateY: 180, rotateZ: 0, scale: 1, z: 0, transition: { type: "spring", stiffness: 70, damping: 11, mass: 0.9 } },
};

function MysteryCard({ card, index, total, initiallyFlipped, onRevealed }: { card: Card; index: number; total: number; initiallyFlipped: boolean; onRevealed: () => void }) {
  const reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(initiallyFlipped);
  const [stage, setStage] = useState<Stage>(initiallyFlipped ? "open" : "sealed");
  const [fresh, setFresh] = useState(false);
  const tilt = useRef<HTMLDivElement>(null);
  const burst = useRef<BurstHandle>(null);
  const kind = KIND[card.kind];
  const Icon = kind.icon;
  const art = photo(pick(kind.art, card.id));

  const reveal = async () => {
    if (flipped) return;
    setFlipped(true);
    onRevealed();
    play("flip");
    buzz(10);
    if (reduce) setStage("open");
    else {
      setStage("lift");
      window.setTimeout(() => {
        setStage("open");
        setFresh(true);
        burst.current?.fire(0.5, 0.5, { colors: [kind.glow, "#f3c969", "#ffffff"], count: 54 });
      }, 400);
    }
    const res = await flipCardAction({ cardId: card.id });
    if (res.ok && res.data.completed.length) toast.success("Mission complete — knowledge pays! 🃏");
  };

  // Tilt toward the pointer and move the light with it (mouse/pen only).
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    const el = tilt.current;
    if (!el || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * 16}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 20}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const onLeave = () => {
    const el = tilt.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "30%");
  };

  const no = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

  return (
    <li className="w-[78vw] max-w-[22rem] shrink-0 snap-center perspective-[1400px] sm:w-auto sm:max-w-none">
      <div className="quest-float" style={{ "--float-delay": `${index * -1.6}s`, "--float-time": `${4.6 + index * 0.7}s` } as CSSProperties}>
        <button
          type="button"
          onClick={reveal}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          aria-pressed={flipped}
          aria-label={flipped ? `${kind.label}: ${card.title}` : `Mystery card ${index + 1} of ${total} — press to reveal`}
          className="group relative block aspect-[5/7] w-full text-left focus-visible:outline-none"
        >
          <div ref={tilt} className="quest-card-tilt relative size-full transform-3d">
            <motion.div className="relative size-full transform-3d" variants={flip} initial={false} animate={stage}>
              {/* Back: sealed, holographic, the nautilus floating above the foil */}
              <div className="quest-card-face absolute inset-0 overflow-hidden border border-gold-300/50 bg-[radial-gradient(120%_85%_at_50%_0%,#0d4a66_0%,#062234_55%,#031019_100%)] shadow-[0_40px_70px_-25px_rgba(0,0,0,0.9)] transform-3d group-focus-visible:ring-4 group-focus-visible:ring-gold-300">
                <div className="quest-holo absolute inset-0" aria-hidden />
                <svg viewBox="0 0 250 350" className="absolute inset-0 size-full" preserveAspectRatio="none" aria-hidden>
                  <rect x="10" y="10" width="230" height="330" fill="none" stroke="#f3c969" strokeOpacity="0.55" />
                  <rect x="16" y="16" width="218" height="318" fill="none" stroke="#f3c969" strokeOpacity="0.2" />
                  {Array.from({ length: 7 }, (_, i) => (
                    <path key={i} d={`M16 ${62 + i * 40} q19 -8 38 0 t38 0 t38 0 t38 0 t38 0 t30 0`} fill="none" stroke="#7fd3dc" strokeOpacity="0.14" />
                  ))}
                </svg>
                <div className="absolute inset-x-5 top-5 flex items-center justify-between font-mono text-[10px] tracking-[0.3em] text-gold-300 uppercase" aria-hidden>
                  <span>Ocean Pulse</span>
                  <span className="tracking-normal">No. {no}</span>
                </div>
                <div className="quest-emblem absolute inset-x-[14%] top-[20%] aspect-square" aria-hidden>
                  <svg viewBox="-60 -60 120 120" className="size-full overflow-visible drop-shadow-[0_0_14px_rgba(243,201,105,0.55)]">
                    <circle r="56" fill="none" stroke="#7fd3dc" strokeOpacity="0.45" strokeDasharray="1 4" className="origin-center animate-[spin_40s_linear_infinite] [transform-box:fill-box] motion-reduce:animate-none" />
                    <circle r="47" fill="none" stroke="#f3c969" strokeOpacity="0.35" />
                    <g transform="rotate(200) scale(0.92)">
                      <path d={NAUTILUS.spiral} fill="none" stroke="#f3c969" strokeWidth="1.6" strokeLinecap="round" />
                      {NAUTILUS.chambers.map((d, i) => (
                        <path key={i} d={d} fill="none" stroke="#f3c969" strokeOpacity="0.55" strokeWidth="0.8" />
                      ))}
                    </g>
                  </svg>
                </div>
                <div className="absolute inset-x-5 bottom-6 text-center" aria-hidden>
                  <p className="chapter-word text-[1.65rem] text-white">Mystery card</p>
                  <p className="quest-tap mt-2 font-mono text-[10px] tracking-[0.35em] text-teal-300 uppercase">Tap to reveal</p>
                </div>
                <span className="absolute top-12 left-5 font-display text-lg text-gold-300/80" aria-hidden>
                  {card.suit}
                </span>
                <span className="absolute right-5 bottom-[5.6rem] rotate-180 font-display text-lg text-gold-300/80" aria-hidden>
                  {card.suit}
                </span>
                <div className="quest-glare pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden />
              </div>

              {/* Face: duotone photograph and line art, then the sourced fact */}
              <div
                className="quest-card-face absolute inset-0 flex flex-col overflow-hidden border bg-[#071b2c] text-white shadow-[0_40px_70px_-25px_rgba(0,0,0,0.9)] [transform:rotateY(180deg)]"
                style={{ borderColor: kind.glow, boxShadow: `0 0 40px -6px ${kind.glow}66, 0 40px 70px -25px rgba(0,0,0,0.9)` }}
              >
                <div className="relative h-[46%] shrink-0 overflow-hidden" style={{ background: `linear-gradient(150deg,${kind.from},${kind.to})` }}>
                  {/* Duotone: the photo's light, the kind's colours */}
                  <Image src={art.file} alt="" fill sizes="360px" className="object-cover opacity-90 mix-blend-luminosity" />
                  <div className="absolute inset-0 opacity-45 mix-blend-color" style={{ background: kind.from }} aria-hidden />
                  <div className="absolute inset-[12%] opacity-90" aria-hidden>
                    <Illustration kind={card.kind} />
                  </div>
                  <div className="quest-holo absolute inset-0 opacity-60" aria-hidden />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,#071b2c)]" aria-hidden />
                  <p className="absolute top-4 left-4 flex items-center gap-2 bg-[#071b2c]/80 py-1 pr-3 pl-1 backdrop-blur-sm">
                    <span className="grid size-6 place-items-center" style={{ background: kind.from }} aria-hidden>
                      <Icon className="size-3.5" />
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.25em] uppercase">{kind.label}</span>
                  </p>
                  <span className="absolute top-3.5 right-4 font-display text-2xl" style={{ color: kind.glow }} aria-hidden>
                    {card.suit}
                  </span>
                  {card.tier !== undefined && <span className="label-caps absolute right-4 bottom-3 bg-gold-300 px-2 py-0.5 text-[0.56rem] text-ink">Deep Ocean edition</span>}
                </div>
                <motion.div
                  className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-5 pt-1 pb-4"
                  data-lenis-prevent
                  initial={false}
                  animate={fresh ? { opacity: [0, 1], y: [14, 0] } : undefined}
                  transition={{ delay: 0.45, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="font-display text-xl leading-tight" style={{ color: kind.glow }}>
                    {card.title}
                  </p>
                  <p className="text-sm leading-relaxed text-white/90">{card.body}</p>
                  <p className="mt-auto border-t border-white/10 pt-2 font-mono text-[10px] leading-snug text-white/75">Source: {card.source}</p>
                </motion.div>
                <div className="quest-glare pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-60" aria-hidden />
              </div>
            </motion.div>

            {/* Light flash as the card turns edge-on, and a ripple when it lands */}
            {fresh && (
              <>
                <motion.span className="pointer-events-none absolute inset-0 bg-white mix-blend-overlay" initial={{ opacity: 0.9 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} aria-hidden />
                <motion.span
                  className="pointer-events-none absolute inset-0 border-2"
                  style={{ borderColor: kind.glow }}
                  initial={{ opacity: 0.9, scale: 1 }}
                  animate={{ opacity: 0, scale: 1.22 }}
                  transition={{ delay: 0.45, duration: 0.9, ease: "easeOut" }}
                  aria-hidden
                />
              </>
            )}
          </div>
          <Burst ref={burst} className="-inset-1/4 size-[150%]" />
        </button>
      </div>
    </li>
  );
}

export function MysteryCards({ cards, flipped, intro, engine }: { cards: Card[]; flipped: string[]; intro: string; engine: "ai" | "rules" }) {
  const [revealed, setRevealed] = useState(() => cards.filter((c) => flipped.includes(c.id)).length);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-white/90">{intro}</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-white/80">
            {engine === "ai" ? <Bot className="size-3.5" aria-hidden /> : <FileText className="size-3.5" aria-hidden />}
            {engine === "ai" ? "Hand chosen by the AI Quest Oracle from the curated deck" : "Hand chosen by rules from the curated deck"} · card contents are never generated
          </p>
        </div>
        <p className="flex items-center gap-3 border border-white/20 bg-water-900/50 px-4 py-2 backdrop-blur-md">
          <span className="flex gap-1.5" aria-hidden>
            {cards.map((c, i) => (
              <span key={c.id} className={cn("h-4 w-3 border transition-all duration-500", i < revealed ? "border-gold-300 bg-gold-300 shadow-[0_0_10px_rgba(243,201,105,0.8)]" : "border-white/50")} />
            ))}
          </span>
          <span className="label-caps text-white">
            {revealed} of {cards.length} revealed
          </span>
        </p>
      </div>
      <ul className="-mx-4 flex snap-x gap-6 overflow-x-auto px-4 pt-6 pb-10 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:gap-10">
        {cards.map((c, i) => (
          <MysteryCard key={c.id} card={c} index={i} total={cards.length} initiallyFlipped={flipped.includes(c.id)} onRevealed={() => setRevealed((n) => Math.min(cards.length, n + 1))} />
        ))}
      </ul>
    </div>
  );
}
