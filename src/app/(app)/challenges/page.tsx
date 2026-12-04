import { Plus, Trophy } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/display";
import { phaseOf, TEMPLATE_META } from "@/features/challenges/domain/templates";
import { listChallenges } from "@/features/challenges/server/queries";
import { weeklyUserLeaderboard } from "@/features/gamification/server/queries";
import { AvatarChip } from "@/features/identity/components/avatar-chip";
import { getDb } from "@/lib/db/client";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Challenges" };

const PHASE_LABEL = { upcoming: "Upcoming", active: "Live", finished: "Finished" } as const;
const PHASE_TONE = { upcoming: "outline", active: "aqua", finished: "neutral" } as const;

export default function ChallengesPage() {
  return (
    <>
      <PageHeader
        photo="surfer-wave"
        eyebrow="Ocean Challenges"
        title="Groups challenge groups"
        description="Beach Guardians, Plastic Awareness, Ocean Explorer, Community Impact — scored on verified actions only."
        actions={
          <Button asChild>
            <Link href="/challenges/new">
              <Plus /> Launch a challenge
            </Link>
          </Button>
        }
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <Suspense fallback={<Skeleton className="h-96" />}>
          <ChallengeList />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-72" />}>
          <WeeklyPeople />
        </Suspense>
      </div>
    </>
  );
}

async function ChallengeList() {
  const rows = await listChallenges(await getDb());
  const now = new Date();
  if (rows.length === 0) {
    return <EmptyState icon={<Trophy />} title="No challenges yet" description="Group organizers can launch the first one." />;
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {rows.map((c) => {
        const phase = phaseOf(c, now);
        return (
          <li key={c.id}>
            <Card className="relative flex h-full flex-col gap-3 transition-colors focus-within:border-teal-600 hover:border-teal-600/50">
              <div className="flex flex-wrap gap-2">
                <Badge tone={PHASE_TONE[phase]}>{PHASE_LABEL[phase]}</Badge>
                {c.openToCommunity && <Badge tone="sun">Open to all</Badge>}
                {c.isDemo && <Badge tone="outline">Demo</Badge>}
              </div>
              <h2 className="font-display text-xl">
                <Link href={`/challenges/${c.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                  {c.title}
                </Link>
              </h2>
              <p className="text-sm text-muted">{TEMPLATE_META[c.template].question}</p>
              <p className="mt-auto text-xs text-muted">
                {formatDate(c.startsAt)} → {formatDate(c.endsAt)} · {c.groups.filter((g) => g.status === "accepted").map((g) => g.name).join(" vs ")}
              </p>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

async function WeeklyPeople() {
  const rows = await weeklyUserLeaderboard(await getDb());
  return (
    <Card>
      <h2 className="flex items-center gap-2 font-display text-lg">
        <Trophy className="size-5 text-gold-600" aria-hidden /> Weekly ocean heroes
      </h2>
      <p className="mt-1 mb-4 text-xs text-muted">Validated engagement points since Monday. No monetary value.</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No validated actions yet this week.</p>
      ) : (
        <ol className="flex flex-col gap-2.5">
          {rows.map((r, i) => (
            <li key={r.userId} className="flex items-center gap-3 text-sm">
              <span className="w-4 text-right font-display text-teal-600">{i + 1}</span>
              <AvatarChip avatar={r.avatar} size="sm" label="" />
              <span className="flex-1 truncate">{r.name}</span>
              <span className="tabular-nums text-muted">{r.points}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
