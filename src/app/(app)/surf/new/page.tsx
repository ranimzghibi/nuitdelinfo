import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, Skeleton } from "@/components/ui/display";
import { SessionForm } from "@/features/surf-sessions/components/session-form";
import { logSessionAction } from "@/features/surf-sessions/server/actions";
import { listSpots } from "@/features/spots/server/queries";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Log a session" };

export default function NewSessionPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Surf Session Tracker" title="Log a session" description="Thirty seconds after you get out of the water. Your data helps Surfrider argue for year-round water monitoring." />
      <Card>
        <Suspense fallback={<Skeleton className="h-[30rem]" />}>
          <NewSession />
        </Suspense>
      </Card>
    </div>
  );
}

async function NewSession() {
  const user = await requireUser("/surf/new");
  const spots = await listSpots(await getDb());
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  // Default: the last 90 minutes, clamped to today so start never falls on the previous day.
  const ninetyAgo = new Date(now.getTime() - 90 * 60_000);
  const earlier = ninetyAgo.getDate() === now.getDate() ? ninetyAgo : new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return (
    <SessionForm
      spots={spots}
      submit={logSessionAction}
      submitLabel="Log session"
      defaults={{
        spotId: user.homeSpotId ?? "",
        date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
        start: `${pad(earlier.getHours())}:${pad(earlier.getMinutes())}`,
        end: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
      }}
    />
  );
}
