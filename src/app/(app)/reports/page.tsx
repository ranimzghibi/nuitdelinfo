import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { MapView } from "@/components/shared/map/map-view";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/display";
import { ObservationDisclaimer } from "@/features/environmental-reports/components/disclaimer";
import { CATEGORY_META, REPORT_CATEGORIES, STATUS_LABEL, type ReportCategory } from "@/features/environmental-reports/domain";
import { listReports } from "@/features/environmental-reports/server/queries";
import { getDb } from "@/lib/db/client";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Observations" };

export default function ReportsPage({ searchParams }: PageProps<"/reports">) {
  return (
    <>
      <PageHeader
        photo="plastic-beach"
        eyebrow="Environmental reporting"
        title="Community observations"
        description="What surfers and beach-goers see on the coast, confirmed by the community."
        actions={
          <Button asChild>
            <Link href="/reports/new">
              <Plus /> Report an observation
            </Link>
          </Button>
        }
      />
      <ObservationDisclaimer className="mb-6" />
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <Reports category={searchParams.then((p) => (REPORT_CATEGORIES as readonly string[]).includes(String(p.category)) ? (p.category as ReportCategory) : undefined)} />
      </Suspense>
    </>
  );
}

async function Reports({ category: categoryPromise }: { category: Promise<ReportCategory | undefined> }) {
  const category = await categoryPromise;
  const reports = await listReports(await getDb(), { category });
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
        {[undefined, ...REPORT_CATEGORIES].map((c) => (
          <Link
            key={c ?? "all"}
            href={c ? `/reports?category=${c}` : "/reports"}
            aria-current={c === category ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm",
              c === category ? "border-teal-600 bg-teal-600/15 text-teal-600" : "border-line text-muted hover:text-ink",
            )}
          >
            {c ? CATEGORY_META[c].label : "All"}
          </Link>
        ))}
      </nav>
      {reports.length === 0 ? (
        <EmptyState title="No observations yet" description="Be the first to report what you see on the coast." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_26rem]">
          <MapView
            className="h-[28rem] lg:h-[36rem]"
            markers={reports.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, label: CATEGORY_META[r.category].label, detail: r.description.slice(0, 80), href: `/reports/${r.id}`, tone: CATEGORY_META[r.category].tone }))}
          />
          <ul className="flex max-h-[36rem] flex-col gap-3 overflow-y-auto pr-1">
            {reports.map((r) => (
              <li key={r.id}>
                <Link href={`/reports/${r.id}`} className="block rounded-sm border border-line bg-paper p-4 hover:border-teal-600/50">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{CATEGORY_META[r.category].label}</span>
                    <Badge tone={r.status === "unverified" ? "outline" : "aqua"}>{STATUS_LABEL[r.status]}</Badge>
                    {r.hazardous && <Badge tone="coral">Hazard</Badge>}
                    {r.isDemo && <Badge tone="outline">Demo</Badge>}
                  </div>
                  <p className="line-clamp-2 text-sm text-muted">{r.description}</p>
                  <p className="mt-2 text-xs text-muted">
                    {formatDateTime(r.observedAt)}
                    {r.spotName ? ` · ${r.spotName}` : ""}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
