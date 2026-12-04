import { Megaphone, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/display";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CampaignCard } from "@/features/campaigns/components/campaign-card";
import { Timeline, UpdateItem } from "@/features/campaigns/components/update-item";
import { listCampaigns, listFeed } from "@/features/campaigns/server/queries";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Campaigns" };

export default function CampaignsPage() {
  return (
    <>
      <PageHeader
        photo="cleanup-bags"
        eyebrow="Ocean Campaigns"
        title="Act together for a beach"
        description="Cleanups, awareness days and community surf days organised by local groups."
        actions={
          <Button asChild>
            <Link href="/campaigns/new">
              <Plus /> Create a campaign
            </Link>
          </Button>
        }
      />
      <Tabs defaultValue="upcoming">
        <TabsList aria-label="Campaign views">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="feed">Community feed</TabsTrigger>
          <TabsTrigger value="past">Past & results</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming">
          <Suspense fallback={<GridSkeleton />}>
            <CampaignGrid when="upcoming" />
          </Suspense>
        </TabsContent>
        <TabsContent value="feed">
          <Suspense fallback={<Skeleton className="h-96" />}>
            <Feed />
          </Suspense>
        </TabsContent>
        <TabsContent value="past">
          <Suspense fallback={<GridSkeleton />}>
            <CampaignGrid when="past" />
          </Suspense>
        </TabsContent>
      </Tabs>
    </>
  );
}

function GridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-96" />
      ))}
    </div>
  );
}

async function CampaignGrid({ when }: { when: "upcoming" | "past" }) {
  const rows = await listCampaigns(await getDb(), { when });
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<Megaphone />}
        title={when === "upcoming" ? "No upcoming campaigns" : "No past campaigns yet"}
        description="Groups publish campaigns from the Campaign Studio."
        action={
          <Button asChild>
            <Link href="/campaigns/new">Open the Studio</Link>
          </Button>
        }
      />
    );
  }
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((c) => (
        <li key={c.id}>
          <CampaignCard campaign={c} />
        </li>
      ))}
    </ul>
  );
}

/** Mission-focused feed: launches, preparation, updates and results — no likes, no follower counts. */
async function Feed() {
  const items = await listFeed(await getDb(), { limit: 40 });
  if (items.length === 0) return <EmptyState title="The feed is calm" description="Updates from campaigns appear here." />;
  return (
    <div className="max-w-3xl">
      <Timeline>
        {items.map((item) => (
          <UpdateItem
            key={item.id}
            kind={item.kind}
            body={item.body}
            image={item.image}
            createdAt={item.createdAt}
            author={item.author}
            context={
              <Link href={`/campaigns/${item.campaignId}`} className="text-ink hover:text-teal-600">
                {item.campaignTitle} · {item.groupName}
              </Link>
            }
          />
        ))}
      </Timeline>
    </div>
  );
}
