import { UsersRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, Skeleton } from "@/components/ui/display";
import { CampaignStudio } from "@/features/campaigns/components/studio/studio";
import { groupsForUser } from "@/features/groups/server/queries";
import { listSpots } from "@/features/spots/server/queries";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Campaign Studio" };

export default function NewCampaignPage({ searchParams }: PageProps<"/campaigns/new">) {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Campaign Studio"
        title="Turn an idea into a campaign"
        description="A guided path from mission to publication. You can preview everything before it goes live."
      />
      <Card>
        <Suspense fallback={<Skeleton className="h-[28rem]" />}>
          <Studio preferredGroup={searchParams.then((p) => (typeof p.group === "string" ? p.group : undefined))} />
        </Suspense>
      </Card>
    </div>
  );
}

async function Studio({ preferredGroup }: { preferredGroup: Promise<string | undefined> }) {
  const user = await requireUser("/campaigns/new");
  const db = await getDb();
  const [memberships, spots, preferred] = await Promise.all([groupsForUser(db, user.id), listSpots(db), preferredGroup]);
  const managed = memberships.filter((g) => g.role === "owner" || g.role === "organizer");
  if (managed.length === 0) {
    return (
      <EmptyState
        icon={<UsersRound />}
        title="Campaigns are organised by groups"
        description="Create a group (you become its owner) or ask a group owner to make you an organizer."
        action={
          <Button asChild>
            <Link href="/groups/new">Create a group</Link>
          </Button>
        }
      />
    );
  }
  const initialGroupId = managed.find((g) => g.id === preferred)?.id ?? managed[0].id;
  return <CampaignStudio groups={managed.map(({ id, name }) => ({ id, name }))} spots={spots} initialGroupId={initialGroupId} />;
}
