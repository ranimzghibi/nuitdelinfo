import { asc, desc, eq, inArray } from "drizzle-orm";
import { challengeParticipants, challenges, groups } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";

export async function listChallenges(db: DbOrTx) {
  const rows = await db
    .select({
      id: challenges.id,
      template: challenges.template,
      title: challenges.title,
      startsAt: challenges.startsAt,
      endsAt: challenges.endsAt,
      openToCommunity: challenges.openToCommunity,
      goalTarget: challenges.goalTarget,
      isDemo: challenges.isDemo,
      hostName: groups.name,
    })
    .from(challenges)
    .innerJoin(groups, eq(groups.id, challenges.hostGroupId))
    .orderBy(desc(challenges.endsAt));
  const participants = rows.length
    ? await db
        .select({ challengeId: challengeParticipants.challengeId, status: challengeParticipants.status, name: groups.name })
        .from(challengeParticipants)
        .innerJoin(groups, eq(groups.id, challengeParticipants.groupId))
        .where(inArray(challengeParticipants.challengeId, rows.map((r) => r.id)))
    : [];
  return rows.map((r) => ({ ...r, groups: participants.filter((p) => p.challengeId === r.id) }));
}

export async function getChallengeDetail(db: DbOrTx, challengeId: string) {
  const [c] = await db
    .select({
      id: challenges.id,
      template: challenges.template,
      title: challenges.title,
      description: challenges.description,
      hostGroupId: challenges.hostGroupId,
      hostName: groups.name,
      openToCommunity: challenges.openToCommunity,
      startsAt: challenges.startsAt,
      endsAt: challenges.endsAt,
      goalTarget: challenges.goalTarget,
      results: challenges.results,
      isDemo: challenges.isDemo,
    })
    .from(challenges)
    .innerJoin(groups, eq(groups.id, challenges.hostGroupId))
    .where(eq(challenges.id, challengeId));
  if (!c) return null;
  const participants = await db
    .select({ groupId: challengeParticipants.groupId, status: challengeParticipants.status, name: groups.name, slug: groups.slug })
    .from(challengeParticipants)
    .innerJoin(groups, eq(groups.id, challengeParticipants.groupId))
    .where(eq(challengeParticipants.challengeId, challengeId))
    .orderBy(asc(groups.name));
  return { ...c, participants };
}
