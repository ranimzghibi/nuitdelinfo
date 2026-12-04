import { and, desc, eq, gte, sql } from "drizzle-orm";
import {
  campaignImpactReports,
  campaignParticipants,
  campaigns,
  environmentalReports,
  pointEvents,
  spots,
  surfSessions,
} from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";

const int = (expr: ReturnType<typeof sql>) => sql<number>`coalesce((${expr}), 0)::int`;

/** Headline numbers; every value is computed from rows, verified and declared kept apart. */
export async function getTotals(db: DbOrTx, now = new Date()) {
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const [row] = await db
    .select({
      sessions: int(sql`select count(*) from ${surfSessions}`),
      minutes: int(sql`select sum(${surfSessions.durationMinutes}) from ${surfSessions}`),
      observations: int(sql`select count(*) from ${environmentalReports}`),
      confirmedObservations: int(sql`select count(*) from ${environmentalReports} where ${environmentalReports.status} <> 'unverified'`),
      campaignsHeld: int(sql`select count(*) from ${campaigns} where ${campaigns.startsAt} < ${now} and ${campaigns.status} <> 'cancelled'`),
      verifiedAttendances: int(sql`select count(*) from ${campaignParticipants} where ${campaignParticipants.status} = 'attended'`),
      activeMembers: int(sql`select count(distinct ${pointEvents.userId}) from ${pointEvents} where ${pointEvents.status} = 'validated' and ${pointEvents.validatedAt} >= ${weekAgo}`),
      demoRows: int(sql`select (select count(*) from ${surfSessions} where ${surfSessions.isDemo}) + (select count(*) from ${environmentalReports} where ${environmentalReports.isDemo})`),
    })
    .from(sql`(select 1) as one`);
  return row;
}

export async function getImpactSplit(db: DbOrTx) {
  return db
    .select({
      status: campaignImpactReports.status,
      reports: sql<number>`count(*)::int`,
      bags: sql<number>`coalesce(sum(${campaignImpactReports.bagsCollected}), 0)::int`,
      kg: sql<number>`coalesce(sum(${campaignImpactReports.estimatedKg}), 0)::float`,
      participants: sql<number>`coalesce(sum(${campaignImpactReports.participantsPresent}), 0)::int`,
    })
    .from(campaignImpactReports)
    .groupBy(campaignImpactReports.status);
}

/** Sessions and observations per ISO week for the last `weeks` weeks (zero-filled). */
export async function getWeeklyActivity(db: DbOrTx, weeks = 8, now = new Date()) {
  const start = new Date(now.getTime() - (weeks - 1) * 7 * 86_400_000);
  const series = sql`generate_series(date_trunc('week', ${start}::timestamptz), date_trunc('week', ${now}::timestamptz), interval '1 week')`;
  const rows = await db
    .select({
      week: sql<string>`to_char(w.week, 'YYYY-MM-DD')`,
      sessions: sql<number>`(select count(*)::int from ${surfSessions} where date_trunc('week', ${surfSessions.startedAt}) = w.week)`,
      observations: sql<number>`(select count(*)::int from ${environmentalReports} where date_trunc('week', ${environmentalReports.observedAt}) = w.week)`,
    })
    .from(sql`${series} as w(week)`)
    .orderBy(sql`w.week`);
  return rows;
}

export async function getCategoryBreakdown(db: DbOrTx) {
  return db
    .select({ category: environmentalReports.category, count: sql<number>`count(*)::int` })
    .from(environmentalReports)
    .groupBy(environmentalReports.category)
    .orderBy(desc(sql`count(*)`));
}

export async function getTopSpots(db: DbOrTx, limit = 6) {
  // Joins + count(distinct) (a correlated subquery here would resolve a bare "id"
  // to the inner table and silently count nothing).
  const sessions = sql<number>`count(distinct ${surfSessions.id})::int`;
  const reports = sql<number>`count(distinct ${environmentalReports.id})::int`;
  return db
    .select({ id: spots.id, name: spots.name, city: spots.city, sessions, reports })
    .from(spots)
    .leftJoin(surfSessions, eq(surfSessions.spotId, spots.id))
    .leftJoin(environmentalReports, eq(environmentalReports.spotId, spots.id))
    .groupBy(spots.id, spots.name, spots.city)
    .orderBy(desc(sql`count(distinct ${surfSessions.id}) + count(distinct ${environmentalReports.id})`), spots.name)
    .limit(limit);
}

export async function getMapLayers(db: DbOrTx, now = new Date()) {
  const [reports, upcoming] = await Promise.all([
    db
      .select({ id: environmentalReports.id, lat: environmentalReports.lat, lng: environmentalReports.lng, category: environmentalReports.category, description: environmentalReports.description })
      .from(environmentalReports)
      .orderBy(desc(environmentalReports.observedAt))
      .limit(150),
    db
      .select({ id: campaigns.id, title: campaigns.title, lat: spots.lat, lng: spots.lng, startsAt: campaigns.startsAt })
      .from(campaigns)
      .innerJoin(spots, eq(spots.id, campaigns.spotId))
      .where(and(gte(campaigns.startsAt, now), eq(campaigns.status, "published"))),
  ]);
  return { reports, upcoming };
}
