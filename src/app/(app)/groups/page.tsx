import { Lock, MapPin, Plus, Trophy, UsersRound } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/display";
import { weeklyGroupLeaderboard } from "@/features/gamification/server/queries";
import { listGroups } from "@/features/groups/server/queries";
import { getDb } from "@/lib/db/client";
import { pluralize } from "@/lib/utils";

export const metadata = { title: "Groups" };

export default function GroupsPage() {
  return (
    <>
      <PageHeader
        photo="sunset-surfers"
        eyebrow="Community"
        title="Groups"
        description="Clubs, associations and friends who organise campaigns and take on challenges together."
        actions={
          <Button asChild>
            <Link href="/groups/new">
              <Plus /> Create a group
            </Link>
          </Button>
        }
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <Suspense fallback={<Skeleton className="h-80" />}>
          <GroupList />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-64" />}>
          <GroupLeaderboard />
        </Suspense>
      </div>
    </>
  );
}

async function GroupList() {
  await connection();
  const groups = await listGroups(await getDb());
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<UsersRound />}
        title="No groups yet"
        description="Start the first one and invite your surf buddies."
        action={
          <Button asChild>
            <Link href="/groups/new">Create a group</Link>
          </Button>
        }
      />
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {groups.map((group) => (
        <li key={group.id}>
          <Link href={`/groups/${group.slug}`} className="group block h-full">
            <Card className="flex h-full flex-col gap-3 transition-colors group-hover:border-teal-600/50">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-xl text-ink">{group.name}</h2>
                {group.visibility === "private" && (
                  <Badge tone="outline">
                    <Lock aria-hidden /> Invite only
                  </Badge>
                )}
              </div>
              <p className="line-clamp-2 flex-1 text-sm text-muted">{group.description || "No description yet."}</p>
              <div className="flex flex-wrap gap-3 text-xs text-muted">
                <span className="flex items-center gap-1">
                  <UsersRound className="size-3.5" aria-hidden /> {pluralize(group.members, "member")}
                </span>
                {group.spot && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden /> {group.spot}
                  </span>
                )}
              </div>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function GroupLeaderboard() {
  await connection();
  const rows = await weeklyGroupLeaderboard(await getDb());
  return (
    <Card>
      <h2 className="flex items-center gap-2 font-display text-lg">
        <Trophy className="size-5 text-gold-600" aria-hidden /> This week&apos;s groups
      </h2>
      <p className="mt-1 mb-4 text-xs text-muted">Validated points earned in group actions since Monday.</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No validated group actions yet this week.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {rows.map((row, i) => (
            <li key={row.groupId} className="flex items-center gap-3 text-sm">
              <span className="w-5 text-right font-display text-teal-600">{i + 1}</span>
              <Link href={`/groups/${row.slug}`} className="flex-1 truncate hover:text-teal-600">
                {row.name}
              </Link>
              <span className="tabular-nums text-muted">{row.points} pts</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
