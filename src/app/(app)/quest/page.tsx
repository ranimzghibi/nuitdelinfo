import { ArrowDown, Trophy } from "lucide-react";
import { Suspense } from "react";
import { CountUp } from "@/components/shared/motion/scroll-choreography";
import { communityValidatedPoints, getUserProgress, weeklyUserLeaderboard } from "@/features/gamification/server/queries";
import { AvatarChip } from "@/features/identity/components/avatar-chip";
import { FeelingLucky, SoundToggle } from "@/features/ocean-quest/components/casino-extras";
import { JackpotRing } from "@/features/ocean-quest/components/jackpot-ring";
import { MysteryCards } from "@/features/ocean-quest/components/mystery-cards";
import { QuestArena } from "@/features/ocean-quest/components/quest-arena";
import { MissionHand, MissionLog, OddsSonar } from "@/features/ocean-quest/components/quest-hand";
import { QuestWorld, Reveal, ZoneHeading } from "@/features/ocean-quest/components/quest-world";
import { JACKPOT_TIERS, jackpotEffects, jackpotState } from "@/features/ocean-quest/domain/jackpot";
import { tableCards } from "@/features/ocean-quest/domain/table-cards";
import { fullDeck } from "@/features/ocean-quest/server/cards";
import { currentOdds, listMyMissions, spinsLeft, todaysHand } from "@/features/ocean-quest/server/service";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import { runAi } from "@/services/ai";
import { questOracleTask } from "@/services/ai/modules/quest-oracle";

export const metadata = { title: "Ocean Quest" };

const panel = "quest-hud relative border border-white/15 bg-water-900/50 p-6 text-white shadow-[0_40px_80px_-40px_rgba(0,0,0,0.9)] backdrop-blur-md sm:p-8";
const JACKPOT_MAX = JACKPOT_TIERS[JACKPOT_TIERS.length - 1].points;

export default function QuestPage() {
  return (
    <Suspense fallback={<QuestLoading />}>
      <Quest />
    </Suspense>
  );
}

function QuestLoading() {
  return (
    <div className="quest-world relative mx-[calc(50%-50vw)] -mt-8 grid h-[max(46rem,calc(100svh-6.5rem))] w-screen place-items-center text-white" aria-busy="true">
      <div className="flex flex-col items-center gap-5">
        <span className="size-16 animate-spin rounded-full border-2 border-teal-300/25 border-t-gold-300" aria-hidden />
        <p className="label-caps text-teal-300">Diving to the table…</p>
      </div>
    </div>
  );
}

/** Progress to the next level as a ring around the level number. */
function LevelRing({ level, progress }: { level: number; progress: number }) {
  const pct = Math.round(progress * 100);
  return (
    <div className="relative size-16 shrink-0" role="progressbar" aria-label="Your progress to the next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <svg viewBox="-34 -34 68 68" className="size-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="level-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7fd3dc" />
            <stop offset="1" stopColor="#f3c969" />
          </linearGradient>
        </defs>
        <circle r="29" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="4" />
        <circle r="29" fill="none" stroke="url(#level-ring)" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${Math.max(pct, 1)} 100`} style={{ filter: "drop-shadow(0 0 4px rgba(127,211,220,0.8))" }} />
      </svg>
      <span className="absolute inset-0 grid place-items-center leading-none" aria-hidden>
        <span className="text-center">
          <span className="block font-mono text-[8px] tracking-[0.2em] text-teal-300 uppercase">Lvl</span>
          <span className="chapter-word text-2xl">{level}</span>
        </span>
      </span>
    </div>
  );
}

async function Quest() {
  const user = await requireUser("/quest");
  const db = await getDb();
  const total = await communityValidatedPoints(db);
  const jackpot = jackpotState(total);
  const deck = fullDeck(jackpotEffects(jackpot).deckTier);
  const [odds, spins, missions, hand, progress, heroes] = await Promise.all([
    currentOdds(db, user.id),
    spinsLeft(db, user.id),
    listMyMissions(db, user.id),
    todaysHand(db, user.id, deck, (input) => runAi(questOracleTask(input, user.id)), user.gearLevel),
    getUserProgress(db, user.id),
    weeklyUserLeaderboard(db, new Date(), 50),
  ]);
  const cards = hand.cardIds.map((id) => deck.find((c) => c.id === id)).filter((c) => c !== undefined);
  const level = progress.level;

  const player = (
    <>
      <p className="label-caps text-teal-300">Spin. Discover. Take action.</p>
      <p className="mt-2 text-sm text-white/85">No stakes, only waves: free to play, nothing to bet — every draw is a way to learn or act for the ocean.</p>
      <div className="mt-5 flex items-center gap-4 border-t border-white/15 pt-5">
        <LevelRing level={level.level} progress={level.progress} />
        <div className="min-w-0">
          <p className="flex items-baseline gap-1.5">
            <CountUp value={level.points} className="chapter-word text-3xl tabular-nums" />
            <span className="text-sm text-white/80">{level.nextAt ? `/ ${level.nextAt} pts` : "pts"}</span>
          </p>
          <p className="label-caps mt-1.5 text-[0.62rem] text-gold-300">{level.name}</p>
        </div>
      </div>
    </>
  );

  const jackpotPanel = (
    <>
      <p className="flex items-center gap-3">
        <span className="grid size-10 place-items-center border border-gold-300/70 bg-gold-300/15 shadow-[0_0_18px_rgba(243,201,105,0.45)]">
          <Trophy className="size-5 text-gold-300" aria-hidden />
        </span>
        <span className="chapter-word text-2xl">Community Jackpot</span>
      </p>
      <p className="mt-4">
        <CountUp value={total} className="chapter-word text-4xl text-gold-300 tabular-nums" />
        <span className="text-sm text-white/80"> / {JACKPOT_MAX.toLocaleString("en-GB")} pts</span>
      </p>
      <div className="relative mt-2 h-1.5 bg-white/15" aria-hidden>
        <div className="h-full bg-[linear-gradient(90deg,#7fd3dc,#f3c969)] shadow-[0_0_12px_rgba(127,211,220,0.8)]" style={{ width: `${Math.max(1, Math.min(100, (total / JACKPOT_MAX) * 100))}%` }} />
        {JACKPOT_TIERS.slice(0, -1).map((t) => (
          <span key={t.points} className={total >= t.points ? "absolute -top-1 h-3.5 w-px bg-gold-300" : "absolute -top-1 h-3.5 w-px bg-white/45"} style={{ left: `${(t.points / JACKPOT_MAX) * 100}%` }} />
        ))}
      </div>
      <p className="mt-3 text-xs text-white/85">{jackpot.next ? `Next unlock at ${jackpot.next.points.toLocaleString("en-GB")} pts: ${jackpot.next.reward}` : "Every unlock reached — together."}</p>
      {heroes.length > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <span className="flex -space-x-2">
            {heroes.slice(0, 4).map((h) => (
              <AvatarChip key={h.userId} avatar={h.avatar} size="sm" label={h.name} className="ring-2 ring-water-900" />
            ))}
          </span>
          <span className="text-xs text-white/85">
            {heroes.length > 4 ? `+${heroes.length - 4} · ` : ""}this week&apos;s ocean heroes
          </span>
        </div>
      )}
      <a href="#jackpot" className="label-caps group mt-4 inline-flex items-center gap-1.5 text-teal-300 hover:text-white">
        See every unlock <ArrowDown className="size-3.5 transition-transform group-hover:translate-y-0.5" aria-hidden />
      </a>
    </>
  );

  return (
    <QuestWorld>
      <QuestArena
        spinsLeft={spins.left}
        allowance={spins.allowance}
        player={player}
        jackpot={jackpotPanel}
        extras={
          <>
            <SoundToggle />
            <FeelingLucky />
          </>
        }
      />

      <section id="quest-deeper" aria-labelledby="hand-heading" className="relative scroll-mt-24 pt-20 pb-16 sm:pt-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <ZoneHeading id="hand-heading" zone={1} kicker="On the table" title="Your hand">
            Your active missions first, then suggestions from the areas you explored least. Each one completes when you really do it.
          </ZoneHeading>
          <MissionHand cards={tableCards(missions, odds)} />
        </div>

        <div className="mx-auto mt-8 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[1.15fr_1fr]">
          <Reveal className={panel}>
            <section aria-labelledby="missions-heading">
              <p className="label-caps text-teal-300">Logbook</p>
              <h3 id="missions-heading" className="chapter-word mt-2 mb-6 text-4xl">
                Your missions
              </h3>
              <MissionLog missions={missions} />
              <p className="mt-5 text-xs text-white/80">Missions complete automatically when you really do the action — confirmations by others count, typing a checkbox does not.</p>
            </section>
          </Reveal>
          <Reveal delay={0.12} className={panel}>
            <section aria-labelledby="odds-heading">
              <p className="label-caps text-teal-300">Table 01 · the draw</p>
              <h3 id="odds-heading" className="chapter-word mt-2 mb-6 text-4xl">
                Your odds
              </h3>
              <OddsSonar odds={odds} />
              <p className="mt-5 text-xs text-white/80">The wheel&apos;s five slices look the same size; the draw itself uses these weights and is made on the server.</p>
            </section>
          </Reveal>
        </div>
      </section>

      <div id="jackpot" className="relative scroll-mt-24 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <JackpotRing state={jackpot} />
        </div>
      </div>

      <section id="cards" aria-labelledby="cards-heading" className="relative scroll-mt-24 pt-16 pb-32 sm:pt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <ZoneHeading id="cards-heading" zone={3} kicker="Table 02 · three cards a day" title="Today's Mystery Cards" />
          <MysteryCards cards={cards} flipped={hand.flipped} intro={hand.intro} engine={hand.engine} />
        </div>
      </section>
    </QuestWorld>
  );
}
