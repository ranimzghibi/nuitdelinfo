import { Bot, Download, FileText, Megaphone, Sparkles, TriangleAlert, Waves } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BarList } from "@/components/shared/charts/bar-list";
import { WeeklyColumns } from "@/components/shared/charts/weekly-columns";
import { MapView } from "@/components/shared/map/map-view";
import { PageHeader } from "@/components/shared/page-header";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/display";
import { getCategoryBreakdown, getImpactSplit, getMapLayers, getTopSpots, getTotals, getWeeklyActivity } from "@/features/dashboard/server/queries";
import { ObservationDisclaimer } from "@/features/environmental-reports/components/disclaimer";
import { CATEGORY_META } from "@/features/environmental-reports/domain";
import { ActivityTracker } from "@/features/ocean-quest/components/activity-tracker";
import { FeelingLucky } from "@/features/ocean-quest/components/casino-extras";
import { getCurrentUser } from "@/lib/auth/current-user";
import { formatDuration } from "@/features/surf-sessions/domain";
import { getDb } from "@/lib/db/client";
import { runAi } from "@/services/ai";
import { insightsTask } from "@/services/ai/modules/insights";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Explore" };

export default function ExplorePage() {
  return (
    <>
      <PageHeader
        photo="aerial-ocean"
        eyebrow="Explore"
        title="The pulse of the coast"
        description="Sessions, observations and campaigns from the community — computed live from the platform's data."
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/surf/new">
                <Waves /> Log a session
              </Link>
            </Button>
            <Button asChild>
              <Link href="/reports/new">
                <TriangleAlert /> Report
              </Link>
            </Button>
            <FeelingLucky variant="outline" />
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <Suspense fallback={<Skeleton className="h-28" />}>
          <Kpis />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-36" />}>
          <Insights />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-[26rem]" />}>
          <CoastMap />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-80" />}>
          <Charts />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-40" />}>
          <Impact />
        </Suspense>
        <ObservationDisclaimer />
      </div>
    </>
  );
}

async function Kpis() {
  const [t, user] = await Promise.all([getDb().then(getTotals), getCurrentUser()]);
  const tiles = [
    { label: "Sessions logged", value: t.sessions, sub: `${formatDuration(t.minutes)} in the water` },
    { label: "Observations", value: t.observations, sub: `${t.confirmedObservations} confirmed by the community` },
    { label: "Campaigns held", value: t.campaignsHeld, sub: `${t.verifiedAttendances} attendances confirmed` },
    { label: "Active members", value: t.activeMembers, sub: "validated actions, last 7 days" },
  ];
  return (
    <section aria-label="Key figures">
      <ActivityTracker event="dashboard.viewed" signedIn={Boolean(user)} />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <Card key={tile.label} className="flex flex-col p-4 sm:p-5">
            <dt className="mt-1 text-sm">{tile.label}</dt>
            <dd className="order-first font-display text-4xl text-ink tabular-nums">{tile.value}</dd>
            <dd className="mt-1 text-xs text-muted">{tile.sub}</dd>
          </Card>
        ))}
      </dl>
      {t.demoRows > 0 && <p className="mt-2 text-xs text-muted">Includes {t.demoRows} fictional demo records, badged “Demo” across the app.</p>}
    </section>
  );
}

/** Ocean Insights: a readable synthesis of the aggregates above (AI with a rules fallback). */
async function Insights() {
  const db = await getDb();
  const [t, weeks, categories, spots, split] = await Promise.all([getTotals(db), getWeeklyActivity(db, 2), getCategoryBreakdown(db), getTopSpots(db, 1), getImpactSplit(db)]);
  const [lastWeek, thisWeek] = weeks;
  const result = await runAi(
    insightsTask({
      sessions: t.sessions,
      observations: t.observations,
      confirmedObservations: t.confirmedObservations,
      activeMembers: t.activeMembers,
      topCategory: categories[0] ? { label: CATEGORY_META[categories[0].category].label, count: categories[0].count } : null,
      topSpot: spots[0] ? { label: spots[0].name, total: spots[0].sessions + spots[0].reports } : null,
      thisWeek: { sessions: thisWeek?.sessions ?? 0, observations: thisWeek?.observations ?? 0 },
      lastWeek: { sessions: lastWeek?.sessions ?? 0, observations: lastWeek?.observations ?? 0 },
      verifiedBags: split.find((s) => s.status === "verified")?.bags ?? 0,
      declaredBags: split.find((s) => s.status === "declared")?.bags ?? 0,
    }),
  );
  return (
    <Card className="border-teal-600/25 bg-gradient-to-br from-teal-600 via-paper to-paper">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-xl">
          <Sparkles className="size-5 text-teal-600" aria-hidden /> Ocean Insights
        </h2>
        <span className="flex items-center gap-1 text-xs text-muted">
          {result.engine === "ai" ? <Bot className="size-3.5" aria-hidden /> : <FileText className="size-3.5" aria-hidden />}
          {result.engine === "ai" ? "AI-written from the figures below" : "Rules-based summary of the figures below"}
        </span>
      </div>
      <p className="mt-3 text-lg">{result.data.headline}</p>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm text-muted">
        {result.data.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </Card>
  );
}

async function CoastMap() {
  const { reports, upcoming } = await getMapLayers(await getDb());
  return (
    <Card className="p-0 sm:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <h2 className="font-display text-xl">
          Observations & upcoming campaigns{" "}
          <Link href="/reports" className="ml-2 text-sm font-normal text-teal-600 hover:underline">
            All observations →
          </Link>
        </h2>
        <ul className="flex gap-4 text-xs text-muted">
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-coral-600" aria-hidden /> Observation</li>
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-gold-300" aria-hidden /> Upcoming campaign</li>
        </ul>
      </div>
      <MapView
        className="m-4 h-[24rem]"
        markers={[
          ...reports.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, label: CATEGORY_META[r.category].label, detail: r.description.slice(0, 90), href: `/reports/${r.id}`, tone: "coral" as const })),
          ...upcoming.map((c) => ({ id: c.id, lat: c.lat, lng: c.lng, label: c.title, detail: formatDate(c.startsAt), href: `/campaigns/${c.id}`, tone: "sun" as const, active: true })),
        ]}
      />
    </Card>
  );
}

async function Charts() {
  const db = await getDb();
  const [weeks, categories, spots] = await Promise.all([getWeeklyActivity(db, 8), getCategoryBreakdown(db), getTopSpots(db, 6)]);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <WeeklyColumns title="Community activity per week (last 8 weeks)" data={weeks} />
      </Card>
      <div className="grid gap-6">
        <Card>
          <BarList title="Observations by category" unit="observations" items={categories.map((c) => ({ key: c.category, label: CATEGORY_META[c.category].label, value: c.count }))} />
        </Card>
        <Card>
          <BarList title="Most active spots" unit="sessions and observations" items={spots.map((s) => ({ key: s.id, label: `${s.name}, ${s.city}`, value: s.sessions + s.reports, detail: `${s.sessions} sessions · ${s.reports} obs.` }))} />
        </Card>
      </div>
    </div>
  );
}

async function Impact() {
  const split = await getImpactSplit(await getDb());
  const verified = split.find((s) => s.status === "verified");
  const declared = split.find((s) => s.status === "declared");
  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-xl">
          <Megaphone className="size-5 text-teal-600" aria-hidden /> Campaign impact
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="ghost" size="sm">
            <a href="/api/export/sessions.csv">
              <Download /> Sessions CSV
            </a>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <a href="/api/export/reports.csv">
              <Download /> Observations CSV
            </a>
          </Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[
          { kind: "verified" as const, row: verified },
          { kind: "declared" as const, row: declared },
        ].map(({ kind, row }) => (
          <div key={kind} className="rounded-sm bg-paper p-4">
            <ProvenanceBadge kind={kind} />
            <dl className="mt-3 grid grid-cols-3 gap-2">
              {[
                ["Campaigns", row?.reports ?? 0],
                ["Bags", row?.bags ?? 0],
                ["≈ kg (estimate)", row ? Math.round(row.kg) : 0],
              ].map(([label, value]) => (
                <div key={label as string} className="flex flex-col">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="order-first font-display text-2xl tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Verified and declared results are never added together. Exports are anonymised (no names or emails).</p>
    </Card>
  );
}
