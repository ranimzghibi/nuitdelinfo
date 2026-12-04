import { and, desc, eq, sql, type SQL } from "drizzle-orm";
import { environmentalReports, profiles, reportConfirmations, spots } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import type { ReportCategory } from "../domain";

const confirmations = sql<number>`(select count(*)::int from ${reportConfirmations} where ${reportConfirmations.reportId} = ${environmentalReports.id})`;

export async function listReports(db: DbOrTx, opts: { category?: ReportCategory; limit?: number } = {}) {
  const filters: SQL[] = [];
  if (opts.category) filters.push(eq(environmentalReports.category, opts.category));
  return db
    .select({
      id: environmentalReports.id,
      category: environmentalReports.category,
      description: environmentalReports.description,
      lat: environmentalReports.lat,
      lng: environmentalReports.lng,
      observedAt: environmentalReports.observedAt,
      photo: environmentalReports.photo,
      hazardous: environmentalReports.hazardous,
      status: environmentalReports.status,
      isDemo: environmentalReports.isDemo,
      confirmations,
      spotName: spots.name,
      spotCity: spots.city,
    })
    .from(environmentalReports)
    .leftJoin(spots, eq(spots.id, environmentalReports.spotId))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(environmentalReports.observedAt))
    .limit(opts.limit ?? 200);
}

export async function getReport(db: DbOrTx, reportId: string, viewerId?: string) {
  const [report] = await db
    .select({
      id: environmentalReports.id,
      userId: environmentalReports.userId,
      category: environmentalReports.category,
      description: environmentalReports.description,
      lat: environmentalReports.lat,
      lng: environmentalReports.lng,
      observedAt: environmentalReports.observedAt,
      photo: environmentalReports.photo,
      hazardous: environmentalReports.hazardous,
      status: environmentalReports.status,
      isDemo: environmentalReports.isDemo,
      confirmations,
      reporter: profiles.displayName,
      spotName: spots.name,
      spotCity: spots.city,
    })
    .from(environmentalReports)
    .leftJoin(profiles, eq(profiles.id, environmentalReports.userId))
    .leftJoin(spots, eq(spots.id, environmentalReports.spotId))
    .where(eq(environmentalReports.id, reportId));
  if (!report) return null;
  const confirmedByViewer = viewerId
    ? (await db
        .select({ userId: reportConfirmations.userId })
        .from(reportConfirmations)
        .where(and(eq(reportConfirmations.reportId, reportId), eq(reportConfirmations.userId, viewerId)))).length > 0
    : false;
  return { ...report, confirmedByViewer };
}
