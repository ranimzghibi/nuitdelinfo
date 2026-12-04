import { Download, Plus, Waves } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/display";
import { ACTIVITY_LABEL, formatDuration, WAVE_LABEL } from "@/features/surf-sessions/domain";
import { listMySessions, mySessionTotals } from "@/features/surf-sessions/server/service";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "My sessions" };

export default function SurfPage({ searchParams }: PageProps<"/surf">) {
  return (
    <>
      <PageHeader
        photo="wave-break"
        eyebrow="Surf Session Tracker"
        title="My sessions"
        description="Your time in the water, where and with whom. Surfrider uses aggregated, anonymous data to document exposure."
        actions={
          <>
            <Button asChild variant="secondary">
              <a href="/api/export/sessions.csv">
                <Download /> Export (CSV)
              </a>
            </Button>
            <Button asChild>
              <Link href="/surf/new">
                <Plus /> Log a session
              </Link>
            </Button>
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Sessions flash={searchParams.then((p) => (p.logged ? "Session logged — thank you for the data!" : p.updated ? "Session updated." : null))} />
      </Suspense>
    </>
  );
}

async function Sessions({ flash }: { flash: Promise<string | null> }) {
  const user = await requireUser("/surf");
  const db = await getDb();
  const [sessions, totals, message] = await Promise.all([listMySessions(db, user.id), mySessionTotals(db, user.id), flash]);
  return (
    <div className="flex flex-col gap-6">
      {message && (
        <p role="status" className="rounded-sm bg-teal-600/10 px-4 py-3 text-sm text-teal-600">
          {message}
        </p>
      )}
      <dl className="grid grid-cols-3 gap-3">
        {[
          ["Sessions", totals.sessions],
          ["Time in the water", formatDuration(totals.minutes)],
          ["Spots", totals.spots],
        ].map(([label, value]) => (
          <Card key={label as string} className="flex flex-col p-4 sm:p-5">
            <dt className="mt-1 text-xs text-muted">{label}</dt>
            <dd className="order-first font-display text-3xl text-teal-600 tabular-nums">{value}</dd>
          </Card>
        ))}
      </dl>
      {sessions.length === 0 ? (
        <EmptyState icon={<Waves />} title="No sessions yet" description="Log your next session right after you get out of the water." action={<Button asChild><Link href="/surf/new">Log a session</Link></Button>} />
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-sm border border-line bg-paper">
          {sessions.map((s) => (
            <li key={s.id}>
              <Link href={`/surf/${s.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 hover:bg-paper">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {s.spotName}, {s.spotCity}
                  </span>
                  <span className="block text-xs text-muted">{formatDateTime(s.startedAt)}</span>
                </span>
                <span className="font-display text-lg tabular-nums text-teal-600">{formatDuration(s.durationMinutes)}</span>
                <span className="flex flex-wrap gap-1.5">
                  {s.waveSize && <Badge tone="outline">{WAVE_LABEL[s.waveSize]} waves</Badge>}
                  {s.activities.slice(0, 2).map((a) => (
                    <Badge key={a}>{ACTIVITY_LABEL[a as keyof typeof ACTIVITY_LABEL] ?? a}</Badge>
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
