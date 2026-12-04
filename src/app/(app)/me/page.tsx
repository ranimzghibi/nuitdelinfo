import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, Skeleton } from "@/components/ui/display";
import { AvatarChip } from "@/features/identity/components/avatar-chip";
import { DeleteAccount } from "@/features/identity/components/delete-account";
import { ProfileForm } from "@/features/identity/components/profile-form";
import { listSpots } from "@/features/spots/server/queries";
import { CampaignCard } from "@/features/campaigns/components/campaign-card";
import { campaignsForUser } from "@/features/campaigns/server/queries";
import { ProgressPanel } from "@/features/gamification/components/progress-panel";
import { getUserProgress, listNotifications } from "@/features/gamification/server/queries";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "My Profile" };

export default function MePage({ searchParams }: PageProps<"/me">) {
  return (
    <>
      <PageHeader eyebrow="My Profile" title="Your ocean log" description="Your identity, progress and settings." />
      <div className="flex flex-col gap-10">
        <Suspense fallback={<Skeleton className="h-72" />}>
          <ProgressSection />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-96" />}>
          <ProfileSection welcome={searchParams.then((p) => p.welcome === "1")} />
        </Suspense>
      </div>
    </>
  );
}

async function ProgressSection() {
  const user = await requireUser("/me");
  const db = await getDb();
  const [progress, notifications, campaigns] = await Promise.all([getUserProgress(db, user.id), listNotifications(db, user.id, 8), campaignsForUser(db, user.id)]);
  return (
    <div className="flex flex-col gap-6">
      <ProgressPanel progress={progress} notifications={notifications} />
      {campaigns.length > 0 && (
        <section aria-labelledby="my-campaigns">
          <h2 id="my-campaigns" className="mb-4 font-display text-2xl">
            My campaigns
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.slice(0, 6).map((c) => (
              <li key={c.id}>
                <CampaignCard campaign={c} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

async function ProfileSection({ welcome }: { welcome: Promise<boolean> }) {
  const user = await requireUser("/me");
  const spots = await listSpots(await getDb());
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <Card>
        {(await welcome) && (
          <p role="status" className="mb-6 rounded-sm bg-teal-600/10 px-4 py-3 text-sm text-teal-600">
            Welcome aboard, {user.displayName}! Pick your avatar chip and gear level to personalise Ocean Pulse.
          </p>
        )}
        <ProfileForm
          defaults={{
            displayName: user.displayName,
            avatar: user.avatar,
            homeSpotId: user.homeSpotId,
            gearLevel: user.gearLevel,
          }}
          spots={spots}
        />
      </Card>
      <aside className="flex flex-col gap-4">
        <Card className="flex items-center gap-4">
          <AvatarChip avatar={user.avatar} size="lg" />
          <div>
            <p className="font-display text-xl">{user.displayName}</p>
            <p className="text-sm text-muted capitalize">{user.gearLevel} gear level</p>
          </div>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold">Privacy</h2>
          <p className="mt-1 mb-3 text-xs text-muted">
            Your email is never shown or exported. Surfrider exports are anonymised.
          </p>
          <DeleteAccount />
        </Card>
      </aside>
    </div>
  );
}
