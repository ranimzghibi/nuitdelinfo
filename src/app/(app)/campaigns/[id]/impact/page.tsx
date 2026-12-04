import { ArrowLeft, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionButton } from "@/components/shared/action-button";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";
import { Badge, Card, Skeleton } from "@/components/ui/display";
import { DeclareImpactForm } from "@/features/campaigns/components/organizer-forms";
import { hasStarted } from "@/features/campaigns/domain/rules";
import { WASTE_LABEL, type WasteCategory } from "@/features/campaigns/domain/types";
import { verifyImpactAction } from "@/features/campaigns/server/actions";
import { getCampaignDetail, type CampaignDetail } from "@/features/campaigns/server/queries";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Impact report" };

export default function ImpactPage({ params }: PageProps<"/campaigns/[id]/impact">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem]" />}>
      <Impact id={params.then((p) => p.id)} />
    </Suspense>
  );
}

async function Impact({ id }: { id: Promise<string> }) {
  const campaignId = await id;
  if (!z.uuid().safeParse(campaignId).success) notFound();
  const [c, viewer] = await Promise.all([getCampaignDetail(await getDb(), campaignId), getCurrentUser()]);
  if (!c) notFound();
  const isOrganizer = c.organizers.some((o) => o.userId === viewer?.id);
  const report = c.impact;
  const canEdit = isOrganizer && hasStarted(c, new Date()) && report?.status !== "verified";
  const canVerify = isOrganizer && report?.status === "declared" && report.declaredBy !== viewer?.id;

  return (
    <>
      <Link href={`/campaigns/${c.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-teal-600">
        <ArrowLeft className="size-4" aria-hidden /> Back to campaign
      </Link>
      <PageHeader eyebrow="Impact report" title={c.title} description={`${c.spotName}, ${c.spotCity} · ${formatDate(c.startsAt)}`} />

      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-6">
          {report ? <ReportView report={report} /> : <EmptyState title="No results recorded yet" description="An organizer records the results after the action." />}
          {canEdit && (
            <Card>
              <h2 className="mb-1 font-display text-xl">{report ? "Update the declared results" : "Declare the results"}</h2>
              <p className="mb-5 text-sm text-muted">Report what was actually observed. A second organizer verifies before results count as verified.</p>
              <DeclareImpactForm
                campaignId={c.id}
                goalUnit={c.goalUnit}
                defaults={{
                  participantsPresent: report?.participantsPresent ?? c.participants.filter((p) => p.status === "attended").length,
                  bagsCollected: report?.bagsCollected ?? null,
                  estimatedKg: report?.estimatedKg ?? null,
                  peopleReached: report?.peopleReached ?? null,
                  wasteCategories: report?.wasteCategories ?? [],
                  beforeImage: report?.beforeImage ?? null,
                  afterImage: report?.afterImage ?? null,
                  comment: report?.comment ?? "",
                }}
              />
            </Card>
          )}
        </div>
        <aside className="flex flex-col gap-4">
          {canVerify && (
            <Card className="border-teal-600/30">
              <h2 className="font-display text-lg">Second-organizer verification</h2>
              <p className="mt-1 mb-4 text-sm text-muted">Confirm these results match what you saw. Verified results are locked.</p>
              <ActionButton action={verifyImpactAction.bind(null, { campaignId: c.id })} confirmMessage="Verify and lock these results?" successMessage="Results verified.">
                Verify results
              </ActionButton>
            </Card>
          )}
          {isOrganizer && report?.status === "declared" && report.declaredBy === viewer?.id && (
            <Card>
              <p className="text-sm text-muted">You declared these results: another organizer or the group owner must verify them.</p>
            </Card>
          )}
          <Card className="flex gap-3">
            <ShieldAlert className="size-6 shrink-0 text-coral-600" aria-hidden />
            <p className="text-sm text-muted">
              Weights are estimates declared by organizers, not laboratory measurements. Hazardous or unknown waste is never
              collected by volunteers: it is reported to the competent authorities.
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}

function ReportView({ report }: { report: NonNullable<CampaignDetail["impact"]> }) {
  const kpis = [
    { label: "Participants present", value: report.participantsPresent },
    { label: "Bags collected", value: report.bagsCollected },
    { label: "Estimated weight", value: report.estimatedKg !== null ? `≈ ${report.estimatedKg} kg` : null },
    { label: "People reached", value: report.peopleReached },
  ].filter((k) => k.value !== null && k.value !== undefined);

  return (
    <Card className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        <ProvenanceBadge kind={report.status === "verified" ? "verified" : "declared"} />
        {report.isDemo && <ProvenanceBadge kind="demo" />}
      </div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="flex flex-col rounded-sm bg-paper p-4">
            <dt className="mt-1 text-xs text-muted">{k.label}</dt>
            <dd className="order-first font-display text-3xl text-teal-600 tabular-nums">{k.value}</dd>
          </div>
        ))}
      </dl>
      {report.wasteCategories.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-medium">Waste categories</h3>
          <div className="flex flex-wrap gap-2">
            {report.wasteCategories.map((cat) => (
              <Badge key={cat} tone="neutral">
                {WASTE_LABEL[cat as WasteCategory] ?? cat}
              </Badge>
            ))}
          </div>
        </div>
      )}
      {(report.beforeImage || report.afterImage) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["Before", report.beforeImage],
            ["After", report.afterImage],
          ].map(([label, src]) =>
            src ? (
              <figure key={label}>
                {/* eslint-disable-next-line @next/next/no-img-element -- user upload served by our own route */}
                <img src={src} alt={`${label} the action`} className="h-48 w-full rounded-sm object-cover" />
                <figcaption className="mt-1 text-xs text-muted">{label}</figcaption>
              </figure>
            ) : null,
          )}
        </div>
      )}
      {report.comment && <blockquote className="border-l-2 border-teal-600/50 pl-4 text-sm text-ink">{report.comment}</blockquote>}
    </Card>
  );
}
