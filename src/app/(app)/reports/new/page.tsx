import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, Skeleton } from "@/components/ui/display";
import { ObservationDisclaimer } from "@/features/environmental-reports/components/disclaimer";
import { ReportForm } from "@/features/environmental-reports/components/report-form";
import { listSpots } from "@/features/spots/server/queries";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Report an observation" };

export default function NewReportPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Environmental reporting" title="Report an observation" description="Litter, floating waste, discoloured water or a bad smell: put it on the map so the community and associations can act." />
      <ObservationDisclaimer className="mb-6" />
      <Card>
        <Suspense fallback={<Skeleton className="h-[34rem]" />}>
          <NewReport />
        </Suspense>
      </Card>
    </div>
  );
}

async function NewReport() {
  const user = await requireUser("/reports/new");
  return <ReportForm spots={await listSpots(await getDb())} homeSpotId={user.homeSpotId} />;
}
