import { UsersRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/display";
import { ChallengeForm } from "@/features/challenges/components/challenge-form";
import { groupsForUser, listGroups } from "@/features/groups/server/queries";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Launch a challenge" };

export default function NewChallengePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Ocean Challenges" title="Launch a challenge" description="Friendly competition between groups — scored only on verified actions, so quality and cooperation win." />
      <Card>
        <Suspense fallback={<Skeleton className="h-[34rem]" />}>
          <NewChallenge />
        </Suspense>
      </Card>
    </div>
  );
}

async function NewChallenge() {
  const user = await requireUser("/challenges/new");
  const db = await getDb();
  const [mine, all] = await Promise.all([groupsForUser(db, user.id), listGroups(db)]);
  const managed = mine.filter((g) => g.role !== "member");
  if (managed.length === 0) {
    return (
      <EmptyState
        icon={<UsersRound />}
        title="Challenges are launched by group organizers"
        description="Create a group or ask your group owner to make you an organizer."
        action={
          <Button asChild>
            <Link href="/groups/new">Create a group</Link>
          </Button>
        }
      />
    );
  }
  return <ChallengeForm myGroups={managed.map(({ id, name }) => ({ id, name }))} otherGroups={all.map(({ id, name }) => ({ id, name }))} />;
}
