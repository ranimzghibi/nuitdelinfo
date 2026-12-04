import { TriangleAlert, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionButton } from "@/components/shared/action-button";
import { MapView } from "@/components/shared/map/map-view";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/display";
import { ObservationDisclaimer } from "@/features/environmental-reports/components/disclaimer";
import { CATEGORY_META, STATUS_LABEL } from "@/features/environmental-reports/domain";
import { confirmReportAction, verifyReportAction } from "@/features/environmental-reports/server/actions";
import { getReport } from "@/features/environmental-reports/server/queries";
import { groupsForUser } from "@/features/groups/server/queries";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import { formatDateTime, pluralize } from "@/lib/utils";

export const metadata = { title: "Observation" };

export default function ReportPage({ params, searchParams }: PageProps<"/reports/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[30rem]" />}>
      <Report id={params.then((p) => p.id)} created={searchParams.then((p) => p.created === "1")} />
    </Suspense>
  );
}

async function Report({ id, created }: { id: Promise<string>; created: Promise<boolean> }) {
  const reportId = await id;
  if (!z.uuid().safeParse(reportId).success) notFound();
  const db = await getDb();
  const viewer = await getCurrentUser();
  const report = await getReport(db, reportId, viewer?.id);
  if (!report) notFound();
  const isAuthor = viewer?.id === report.userId;
  const canVerify =
    viewer && !isAuthor && report.status !== "organizer_verified" && (await groupsForUser(db, viewer.id)).some((g) => g.role !== "member");

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {(await created) && (
        <p role="status" className="rounded-sm bg-teal-600/10 px-4 py-3 text-sm text-teal-600">
          Thank you! Your observation is on the map. Points are validated once someone confirms it.
        </p>
      )}
      <header>
        <div className="mb-3 flex flex-wrap gap-2">
          <ProvenanceBadge kind="community" />
          <Badge tone={report.status === "unverified" ? "outline" : "aqua"}>{STATUS_LABEL[report.status]}</Badge>
          {report.isDemo && <ProvenanceBadge kind="demo" />}
        </div>
        <h1 className="font-display text-4xl">{CATEGORY_META[report.category].label}</h1>
        <p className="mt-2 text-sm text-muted">
          {formatDateTime(report.observedAt)}
          {report.spotName ? ` · near ${report.spotName}, ${report.spotCity}` : ""} · reported by {report.reporter ?? "a former member"}
        </p>
      </header>

      {report.hazardous && (
        <p role="alert" className="flex gap-2 rounded-sm bg-coral-600/10 p-4 text-sm text-coral-600">
          <TriangleAlert className="size-5 shrink-0" aria-hidden />
          Flagged as possibly hazardous: do not touch it. The competent authorities must handle it.
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <p className="whitespace-pre-line">{report.description}</p>
          {report.photo && (
            // eslint-disable-next-line @next/next/no-img-element -- user upload served by our own route
            <img src={report.photo} alt="Photo of the observation" className="max-h-72 w-full rounded-sm object-cover" />
          )}
          <p className="flex items-center gap-2 text-sm text-muted">
            <Users className="size-4" aria-hidden /> {pluralize(report.confirmations, "confirmation")}
          </p>
          <div className="flex flex-wrap gap-2">
            {!viewer && (
              <Button asChild variant="secondary">
                <Link href={`/sign-in?next=/reports/${report.id}`}>Sign in to confirm</Link>
              </Button>
            )}
            {viewer && !isAuthor && !report.confirmedByViewer && (
              <ActionButton action={confirmReportAction.bind(null, { reportId: report.id })} successMessage="Thanks for confirming!">
                I saw it too
              </ActionButton>
            )}
            {report.confirmedByViewer && <Badge tone="aqua">You confirmed this</Badge>}
            {canVerify && (
              <ActionButton variant="outline" action={verifyReportAction.bind(null, { reportId: report.id })} successMessage="Observation verified.">
                Verify as organizer
              </ActionButton>
            )}
          </div>
        </Card>
        <MapView className="h-80" markers={[{ id: report.id, lat: report.lat, lng: report.lng, label: CATEGORY_META[report.category].label, tone: "coral", active: true }]} center={{ lat: report.lat, lng: report.lng }} zoom={13} />
      </div>
      <ObservationDisclaimer />
    </div>
  );
}
