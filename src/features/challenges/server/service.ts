import { and, eq, inArray, isNull } from "drizzle-orm";
import { notify, recordEvent } from "@/features/gamification/server/service";
import { requireGroupRole } from "@/features/groups/server/service";
import { challengeParticipants, challenges, groupMembers, type FrozenResults } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { collectiveImpact, rankStandings, scoreFor } from "../domain/scoring";
import { phaseOf } from "../domain/templates";
import type { CreateChallengeInput } from "../schema";
import { gatherFacts } from "./facts";

async function notifyManagers(db: DbOrTx, groupId: string, n: { title: string; href: string }) {
  const managers = await db
    .select({ userId: groupMembers.userId })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), inArray(groupMembers.role, ["owner", "organizer"])));
  for (const m of managers) await notify(db, m.userId, { kind: "challenge", ...n });
}

export async function findChallenge(db: DbOrTx, challengeId: string) {
  const [c] = await db.select().from(challenges).where(eq(challenges.id, challengeId));
  if (!c) throw new NotFoundError("Challenge");
  return c;
}

export async function createChallenge(db: DbOrTx, actorId: string, input: CreateChallengeInput, now = new Date()) {
  await requireGroupRole(db, input.hostGroupId, actorId);
  if (input.endsAt <= now) throw new ValidationError("The challenge must end in the future.", { endsAt: ["Must be in the future."] });
  return db.transaction(async (tx) => {
    const [c] = await tx
      .insert(challenges)
      .values({
        template: input.template,
        title: input.title,
        description: input.description,
        hostGroupId: input.hostGroupId,
        createdBy: actorId,
        openToCommunity: input.openToCommunity,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        goalTarget: input.goalTarget,
      })
      .returning({ id: challenges.id });
    await tx.insert(challengeParticipants).values({ challengeId: c.id, groupId: input.hostGroupId, status: "accepted", respondedAt: now });
    await recordEvent(tx, { userId: actorId, source: "challenge_joined", refId: c.id, groupId: input.hostGroupId }, now);
    if (input.opponentGroupId) {
      await tx.insert(challengeParticipants).values({ challengeId: c.id, groupId: input.opponentGroupId, status: "invited" });
      await notifyManagers(tx, input.opponentGroupId, { title: `Your group was challenged: ${input.title}`, href: `/challenges/${c.id}` });
    }
    return c;
  });
}

export async function respondToChallenge(
  db: DbOrTx,
  actorId: string,
  input: { challengeId: string; groupId: string; accept: boolean },
  now = new Date(),
) {
  await requireGroupRole(db, input.groupId, actorId);
  const c = await findChallenge(db, input.challengeId);
  if (phaseOf(c, now) === "finished") throw new ConflictError("This challenge is over.");
  const [row] = await db
    .update(challengeParticipants)
    .set({ status: input.accept ? "accepted" : "declined", respondedAt: now })
    .where(and(eq(challengeParticipants.challengeId, c.id), eq(challengeParticipants.groupId, input.groupId), eq(challengeParticipants.status, "invited")))
    .returning({ groupId: challengeParticipants.groupId });
  if (!row) throw new ForbiddenError("There is no pending invitation for this group.");
  if (input.accept) {
    await recordEvent(db, { userId: actorId, source: "challenge_joined", refId: c.id, groupId: input.groupId }, now);
  }
  await notifyManagers(db, c.hostGroupId, { title: `Challenge ${input.accept ? "accepted" : "declined"}: ${c.title}`, href: `/challenges/${c.id}` });
}

export async function joinOpenChallenge(db: DbOrTx, actorId: string, input: { challengeId: string; groupId: string }, now = new Date()) {
  await requireGroupRole(db, input.groupId, actorId);
  const c = await findChallenge(db, input.challengeId);
  if (!c.openToCommunity) throw new ForbiddenError("This challenge is by invitation only.");
  if (phaseOf(c, now) === "finished") throw new ConflictError("This challenge is over.");
  const inserted = await db
    .insert(challengeParticipants)
    .values({ challengeId: c.id, groupId: input.groupId, status: "accepted", respondedAt: now })
    .onConflictDoNothing()
    .returning({ groupId: challengeParticipants.groupId });
  if (inserted.length) await recordEvent(db, { userId: actorId, source: "challenge_joined", refId: c.id, groupId: input.groupId }, now);
}

/** Live standings during the period (computed from verified facts). */
export async function computeStandings(db: DbOrTx, c: { id: string; template: Parameters<typeof scoreFor>[0]; startsAt: Date; endsAt: Date }, now = new Date()) {
  const accepted = await db
    .select({ groupId: challengeParticipants.groupId })
    .from(challengeParticipants)
    .where(and(eq(challengeParticipants.challengeId, c.id), eq(challengeParticipants.status, "accepted")));
  const to = now < c.endsAt ? now : c.endsAt;
  const facts = await gatherFacts(db, accepted.map((a) => a.groupId), c.startsAt, to);
  return { standings: rankStandings(facts.map((f) => ({ groupId: f.groupId, name: f.name, score: scoreFor(c.template, f) }))), collective: collectiveImpact(facts) };
}

/** Freezes results once the end date has passed (idempotent; later data never changes them). */
export async function finalizeIfEnded(db: DbOrTx, challengeId: string, now = new Date()): Promise<FrozenResults | null> {
  const c = await findChallenge(db, challengeId);
  if (c.results) return c.results;
  if (phaseOf(c, now) !== "finished") return null;
  const { standings, collective } = await computeStandings(db, c, now);
  const results: FrozenResults = { finalizedAt: now.toISOString(), standings, collective };
  const [row] = await db
    .update(challenges)
    .set({ results })
    .where(and(eq(challenges.id, c.id), isNull(challenges.results)))
    .returning({ results: challenges.results });
  return row?.results ?? (await findChallenge(db, challengeId)).results;
}
