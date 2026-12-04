import { ArrowRight, Dices } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Kicker, MoreRule, StoryCard, VerticalWord } from "@/components/shared/editorial";
import { CountUp, Rise, ScrollChoreography } from "@/components/shared/motion/scroll-choreography";
import { Skeleton } from "@/components/ui/display";
import { credit, photo, type MediaSlot } from "@/config/media";
import { CampaignCover } from "@/features/campaigns/components/campaign-cover";
import { CAMPAIGN_TYPE_META } from "@/features/campaigns/domain/types";
import { listCampaigns } from "@/features/campaigns/server/queries";
import { getImpactSplit, getTotals } from "@/features/dashboard/server/queries";
import { communityValidatedPoints, weeklyGroupLeaderboard } from "@/features/gamification/server/queries";
import { listGroups } from "@/features/groups/server/queries";
import { SwellDive } from "@/features/landing/components/swell-dive";
import { INTRO_DECISION_SCRIPT, SwellHero } from "@/features/landing/components/swell-hero";
import { TeamEmblem } from "@/features/landing/components/team-emblem";
import { listProducts } from "@/features/smart-gear/server/catalog";
import { getDb } from "@/lib/db/client";
import { formatDate } from "@/lib/utils";

function ChapterTitle({ id, kicker, lines, tone = "ink" }: { id: string; kicker: string; lines: [string, string]; tone?: "ink" | "white" }) {
  return (
    <div data-reveal="lines">
      <Kicker className={tone === "white" ? "text-teal-300" : undefined}>{kicker}</Kicker>
      <h2 id={id} className={`mt-4 chapter-word text-[14vw] sm:text-7xl lg:text-8xl ${tone === "white" ? "text-white" : "text-ink"}`}>
        <span className="mask-line">
          <span>{lines[0]}</span>
        </span>{" "}
        <span className="mask-line">
          <span className={tone === "white" ? "text-teal-300" : "text-teal-500"}>{lines[1]}</span>
        </span>
      </h2>
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      {/* Decides before paint whether the daylight intro plays (no flash). */}
      <script dangerouslySetInnerHTML={{ __html: INTRO_DECISION_SCRIPT }} />
      <SwellHero />
      <ScrollChoreography />
      <SwellDive />

      {/* PULSE — live figures */}
      <section id="pulse" aria-label="Live community figures" className="border-y border-line bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 xl:px-16">
          <Suspense fallback={<Skeleton className="h-36" />}>
            <LiveStats />
          </Suspense>
        </div>
      </section>

      {/* 01 — CAMPAIGNS as stories */}
      <section aria-labelledby="act-title" className="relative overflow-hidden bg-white pt-28 pb-36">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 xl:px-16">
          <VerticalWord>Campaigns</VerticalWord>
          <div className="grid gap-16 lg:grid-cols-[0.9fr_1.6fr] lg:pl-28">
            <div className="lg:pt-10">
              <ChapterTitle id="act-title" kicker="01 — Act together" lines={["One beach.", "One mission."]} />
              <p className="mt-6 max-w-sm text-ink-soft">
                Groups turn an idea into a cleanup, an awareness day or a community surf day — with a safety framework, and results verified by a
                second organizer.
              </p>
            </div>
            <Suspense fallback={<Skeleton className="h-96" />}>
              <CampaignStories />
            </Suspense>
          </div>
          <div className="mt-20 flex justify-center">
            <Link href="/campaigns" className="label-caps inline-flex h-12 items-center border border-ink px-10 text-ink transition-colors hover:bg-ink hover:text-white">
              All campaigns
            </Link>
          </div>
        </div>
        {/* The reference's corner of whitewater */}
        <div className="pointer-events-none absolute bottom-0 left-0 h-56 w-[46rem] max-w-[90vw] [mask-image:radial-gradient(120%_100%_at_0%_100%,#000_35%,transparent_70%)]" aria-hidden>
          <Image src={photo("surf-barrel").file} alt="" fill sizes="50vw" className="object-cover object-[20%_92%]" />
        </div>
      </section>

      {/* Moments */}
      <section aria-label="Moments from the community" className="bg-white pb-28">
        <PhotoStrips />
      </section>

      {/* 02 — CHALLENGES arena */}
      <section aria-labelledby="compete-title" className="surface-paper relative overflow-hidden py-28">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 xl:px-16">
          <VerticalWord side="right">Challenges</VerticalWord>
          <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:pr-36">
            <div>
              <ChapterTitle id="compete-title" kicker="02 — Compete for good" lines={["Groups challenge", "groups."]} />
              <p className="mt-6 max-w-md text-ink-soft">Beach Guardians, Ocean Explorer, Community Impact… scored only on verified actions — cooperation wins.</p>
              <Link href="/challenges" className="label-caps mt-8 inline-flex h-12 items-center gap-3 bg-ink px-8 text-white transition-colors hover:bg-teal-600">
                Enter the arena <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <Suspense fallback={<Skeleton className="h-80" />}>
              <Arena />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 03 — QUEST on the water */}
      <section aria-labelledby="play-title" className="surface-water relative overflow-hidden py-28">
        <p className="chapter-word pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 text-[34vw] leading-none text-white/[0.07]" aria-hidden>
          Quest
        </p>
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1fr_1fr] xl:px-16">
          <div>
            <ChapterTitle id="play-title" kicker="03 — Play, no stakes" lines={["Ocean", "Quest."]} tone="white" />
            <p className="mt-6 max-w-md text-white/85">
              Spin the Mission Wheel, flip Mystery Cards, fill the Community Jackpot. No money, no bets — every draw is an action for the ocean.
            </p>
            <Link href="/quest" className="label-caps mt-8 inline-flex h-12 items-center gap-3 border border-white px-8 text-white transition-colors hover:bg-white hover:text-water-800">
              <Dices className="size-4" aria-hidden /> Enter the arcade
            </Link>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-sm" aria-hidden data-depth="0.12">
            <div className="absolute inset-0 rounded-full bg-[conic-gradient(#2bb5a7_0_72deg,#1b4d72_72deg_144deg,#ce8a2e_144deg_216deg,#087e95_216deg_288deg,#b5543f_288deg_360deg)] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.6)] motion-safe:animate-[spin_40s_linear_infinite]" />
            <div className="absolute inset-[36%] rounded-full border-4 border-white bg-water-800" />
            <div className="absolute -top-3 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[12px] border-t-[22px] border-x-transparent border-t-white" />
          </div>
        </div>
      </section>

      {/* 04 — SMART GEAR */}
      <section aria-labelledby="gear-title" className="relative overflow-hidden bg-white py-28">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 xl:px-16">
          <VerticalWord>Gear</VerticalWord>
          <div className="grid gap-16 lg:grid-cols-[0.9fr_1.4fr] lg:pl-28">
            <div className="lg:pt-10">
              <ChapterTitle id="gear-title" kicker="04 — Smart Gear" lines={["Gear that speaks", "your level."]} />
              <p className="mt-6 max-w-sm text-ink-soft">A simple sock stays simple. A gravel bike gets technical. Beginner, Intermediate or Expert — every fact comes from Decathlon data.</p>
              <Link href="/gear" className="label-caps mt-8 inline-flex h-12 items-center border border-ink px-8 text-ink transition-colors hover:bg-ink hover:text-white">
                Open the showroom
              </Link>
            </div>
            <GearStories />
          </div>
        </div>
      </section>

      {/* FINAL — back to the beach */}
      <section aria-labelledby="final-title" className="relative flex min-h-[92svh] items-end overflow-hidden text-white">
        <Image src={photo("aerial-ocean").file} alt="Aerial view of reef-lined ocean off Oahu" fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,48,61,0.1),rgba(5,48,61,0.75))]" aria-hidden />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6 xl:px-16" data-reveal="lines">
          <h2 id="final-title" className="chapter-word text-[16vw] sm:text-9xl">
            <span className="mask-line">
              <span>Become</span>
            </span>{" "}
            <span className="mask-line">
              <span className="text-teal-300">the change.</span>
            </span>
          </h2>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/sign-up" className="label-caps inline-flex h-14 items-center gap-3 bg-white px-8 text-ink transition-colors hover:bg-teal-300">
              Join the Swell <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/surf/new" className="label-caps inline-flex h-14 items-center border border-white px-8 transition-colors hover:bg-white hover:text-ink">
              Log a session
            </Link>
          </div>
          <p className="mt-10 text-xs text-white/80">
            Community observations are visual reports, not scientific water-quality analyses. {credit("aerial-ocean")}
          </p>
        </div>
      </section>
    </>
  );
}

async function LiveStats() {
  const db = await getDb();
  const [t, split, jackpot] = await Promise.all([getTotals(db), getImpactSplit(db), communityValidatedPoints(db)]);
  const verifiedBags = split.find((s) => s.status === "verified")?.bags ?? 0;
  const stats = [
    { value: t.sessions, label: "surf sessions logged" },
    { value: t.observations, label: "coastal observations" },
    { value: verifiedBags, label: "bags of litter (verified)" },
    { value: jackpot, label: "points in the Community Jackpot" },
  ];
  return (
    <div>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col">
            <dt className="label-caps mt-3 text-ink">{s.label}</dt>
            <dd className="order-first chapter-word text-6xl text-teal-500 tabular-nums sm:text-7xl">
              <CountUp value={s.value} />
            </dd>
          </div>
        ))}
      </dl>
      {t.demoRows > 0 && <p className="mt-8 text-xs text-muted">Live figures from this instance, including fictional demo data.</p>}
    </div>
  );
}

async function CampaignStories() {
  const rows = await listCampaigns(await getDb(), { when: "upcoming", limit: 3 });
  if (rows.length === 0) return <p className="text-muted">No campaign scheduled yet.</p>;
  const offsets = ["lg:mt-0", "lg:mt-40", "lg:-mt-24 lg:col-start-1"];
  return (
    <Rise className="grid gap-x-12 gap-y-14 sm:grid-cols-2">
      {rows.map((c, i) => (
        <div key={c.id} className={offsets[i]}>
          <StoryCard
            href={`/campaigns/${c.id}`}
            kicker={CAMPAIGN_TYPE_META[c.type].label}
            title={c.title}
            align={i === 1 ? "left" : "right"}
            image={<CampaignCover cover={c.coverImage} sizes="(min-width: 1024px) 22vw, 80vw" />}
            meta={
              <>
                {formatDate(c.startsAt)} · {c.spotCity} · {c.registered}/{c.maxParticipants} joined
              </>
            }
          />
        </div>
      ))}
    </Rise>
  );
}

const STRIPS: Array<{ slot: MediaSlot; label: string; alt: string }> = [
  { slot: "cleanup-bags", label: "Cleanups", alt: "Volunteers collecting litter into reusable bags" },
  { slot: "surfer-wave", label: "Surf days", alt: "A surfer riding a breaking wave" },
  { slot: "turtle", label: "Wildlife", alt: "A green sea turtle swimming" },
  { slot: "plastic-beach", label: "Observations", alt: "A beach strewn with plastic debris" },
  { slot: "lagoon", label: "Our coast", alt: "An emerald lagoon between limestone cliffs" },
];

/** Accordion of portrait strips: hover or focus opens one (pure CSS). */
function PhotoStrips() {
  return (
    <ul className="mx-auto flex h-[56svh] max-w-7xl gap-2 px-4 sm:px-6 xl:px-16">
      {STRIPS.map((s) => (
        <li key={s.slot} tabIndex={0} className="group relative flex-1 overflow-hidden shadow-card transition-[flex-grow] duration-700 ease-out outline-none hover:flex-[4] focus-visible:flex-[4] focus-visible:ring-2 focus-visible:ring-teal-600">
          <Image src={photo(s.slot).file} alt={s.alt} fill sizes="(min-width: 1024px) 40vw, 60vw" className="object-cover grayscale-[35%] transition-[transform,filter] duration-700 group-hover:scale-105 group-hover:grayscale-0" />
          <span className="label-caps label-vertical absolute bottom-4 left-3 text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.6)]">{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

async function Arena() {
  const db = await getDb();
  const [weekly, groups] = await Promise.all([weeklyGroupLeaderboard(db), listGroups(db)]);
  const rows = weekly.length ? weekly.map((w) => ({ name: w.name, value: w.points, unit: "pts this week" })) : groups.slice(0, 4).map((g) => ({ name: g.name, value: g.members, unit: "members" }));
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Rise as="ol" className="flex flex-col self-end border-t border-ink">
      {rows.slice(0, 4).map((r, i) => (
        <div key={r.name} className="flex items-center gap-5 border-b border-ink/15 py-5">
          <span className="chapter-word w-12 text-5xl text-transparent [-webkit-text-stroke:1.5px_var(--color-ink)]">{i + 1}</span>
          <TeamEmblem name={r.name} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-sm font-extrabold">{r.name}</p>
            <div className="mt-2 h-1 bg-ink/10">
              <div className="h-full bg-teal-500" style={{ width: `${(r.value / max) * 100}%` }} />
            </div>
          </div>
          <span className="text-right">
            <span className="chapter-word block text-4xl text-teal-600 tabular-nums">{r.value}</span>
            <span className="label-caps block text-[0.6rem] text-muted">{r.unit}</span>
          </span>
        </div>
      ))}
    </Rise>
  );
}

function GearStories() {
  const products = listProducts().slice(0, 2);
  return (
    <div className="grid gap-x-12 gap-y-14 sm:grid-cols-2">
      {products.map((p, i) => (
        <div key={p.slug} className={i === 1 ? "sm:mt-32" : ""} data-depth={i === 1 ? "0.16" : "0.05"}>
          <StoryCard
            href={`/gear/${p.slug}`}
            kicker={`${p.complexity.level} product`}
            title={p.name}
            align={i === 1 ? "left" : "right"}
            cta="Open the sheet"
            image={
              p.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element -- Decathlon CDN product photo from the data
                <img src={p.images[0]} alt="" className="h-full w-full bg-white object-contain p-1 mix-blend-multiply" />
              ) : (
                <span className="block h-full w-full bg-white" />
              )
            }
          />
        </div>
      ))}
      <p className="sm:col-span-2">
        <MoreRule label="Facts from the product data — never invented" className="text-muted" />
      </p>
    </div>
  );
}
