import { and, eq, gte, inArray, lte, ne, sql } from "drizzle-orm";
import { union } from "drizzle-orm/pg-core";
import { goalProgress } from "@/features/campaigns/domain/rules";
import {
  campaignImpactReports,
  campaignParticipants,
  campaigns,
  environmentalReports,
  groupMembers,
  groups,
  surfSessions,
} from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import type { GroupFacts } from "../domain/scoring";

/**
 * Gathers verified facts per group for [from, to]. Everything here comes from
 * second-person-validated data: organizer-confirmed attendance, verified impact
 * reports, community-confirmed observations.
 */
export async function gatherFacts(db: DbOrTx, groupIds: string[], from: Date, to: Date): Promise<GroupFacts[]> {
  if (groupIds.length === 0) return [];
  const names = await db.select({ id: groups.id, name: groups.name }).from(groups).where(inArray(groups.id, groupIds));
  const inPeriod = and(inArray(campaigns.groupId, groupIds), gte(campaigns.startsAt, from), lte(campaigns.startsAt, to));

  const cleanups = await db
    .select({ groupId: campaigns.groupId, n: sql<number>`count(*)::int` })
    .from(campaignParticipants)
    .innerJoin(campaigns, eq(campaigns.id, campaignParticipants.campaignId))
    .where(and(inPeriod, eq(campaigns.type, "beach_cleanup"), eq(campaignParticipants.status, "attended")))
    .groupBy(campaigns.groupId);

  const awareness = await db
    .select({ groupId: campaigns.groupId, n: sql<number>`count(*)::int` })
    .from(campaigns)
    .innerJoin(campaignImpactReports, eq(campaignImpactReports.campaignId, campaigns.id))
    .where(and(inPeriod, inArray(campaigns.type, ["awareness", "educational", "waste_reduction"]), eq(campaignImpactReports.status, "verified")))
    .groupBy(campaigns.groupId);

  // Distinct places documented by members: session spots ∪ confirmed observation places.
  const sessionPlaces = db
    .select({ userId: surfSessions.userId, place: sql<string>`${surfSessions.spotId}::text`.as("place") })
    .from(surfSessions)
    .where(and(gte(surfSessions.startedAt, from), lte(surfSessions.startedAt, to)));
  const reportPlaces = db
    .select({
      userId: sql<string>`${environmentalReports.userId}`.as("user_id"),
      place: sql<string>`coalesce(${environmentalReports.spotId}::text, round(${environmentalReports.lat}::numeric, 2) || ',' || round(${environmentalReports.lng}::numeric, 2))`.as("place"),
    })
    .from(environmentalReports)
    .where(and(ne(environmentalReports.status, "unverified"), gte(environmentalReports.observedAt, from), lte(environmentalReports.observedAt, to)));
  const places = union(sessionPlaces, reportPlaces).as("places");
  const spotsDocumented = await db
    .select({ groupId: groupMembers.groupId, n: sql<number>`count(distinct ${places.place})::int` })
    .from(groupMembers)
    .innerJoin(places, eq(places.userId, groupMembers.userId))
    .where(inArray(groupMembers.groupId, groupIds))
    .groupBy(groupMembers.groupId);

  const assessed = await db
    .select({
      groupId: campaigns.groupId,
      goalUnit: campaigns.goalUnit,
      goalTarget: campaigns.goalTarget,
      participantsPresent: campaignImpactReports.participantsPresent,
      bagsCollected: campaignImpactReports.bagsCollected,
      estimatedKg: campaignImpactReports.estimatedKg,
      peopleReached: campaignImpactReports.peopleReached,
      attended: sql<number>`(select count(*)::int from ${campaignParticipants} where ${campaignParticipants.campaignId} = ${campaigns.id} and ${campaignParticipants.status} = 'attended')`,
    })
    .from(campaigns)
    .innerJoin(campaignImpactReports, eq(campaignImpactReports.campaignId, campaigns.id))
    .where(and(inPeriod, eq(campaignImpactReports.status, "verified")));

  return names.map(({ id, name }) => ({
    groupId: id,
    name,
    attendedCleanups: cleanups.find((r) => r.groupId === id)?.n ?? 0,
    verifiedAwarenessActions: awareness.find((r) => r.groupId === id)?.n ?? 0,
    documentedSpots: spotsDocumented.find((r) => r.groupId === id)?.n ?? 0,
    goalRatios: assessed
      .filter((c) => c.groupId === id)
      .map((c) => {
        const p = goalProgress(c.goalUnit, c.goalTarget, { registered: c.attended, attended: c.attended }, { ...c, status: "verified" });
        return p.target > 0 ? p.value / p.target : 0;
      }),
  }));
}
