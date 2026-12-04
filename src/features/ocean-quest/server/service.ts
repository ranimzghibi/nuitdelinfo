import { randomInt } from "node:crypto";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { recordActivity } from "@/features/gamification/server/activity";
import { communityValidatedPoints } from "@/features/gamification/server/queries";
import { MISSIONS, type MissionCategory } from "@/features/gamification/domain/activity";
import { campaignParticipants, environmentalReports, missions, pointEvents, questDraws, surfSessions, userMissions } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ConflictError, NotFoundError } from "@/lib/errors";
import type { AiResult } from "@/services/ai/run";
import type { OracleInput, OracleOutput } from "@/services/ai/modules/quest-oracle";
import type { Card } from "../domain/deck";
import { jackpotEffects, jackpotState } from "../domain/jackpot";
import { drawCategory, spinAllowance, wheelOdds, WHEEL_CATEGORIES, type Odds } from "../domain/wheel";

const DAY = 86_400_000;
const startOfUtcDay = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

/** Recent actions per wheel category (last 14 days): drives personalised odds and the oracle. */
export async function recentActions(db: DbOrTx, userId: string, now = new Date()): Promise<Record<MissionCategory, number>> {
  const since = new Date(now.getTime() - 14 * DAY);
  const count = async (q: Promise<Array<{ n: number }>>) => (await q)[0]?.n ?? 0;
  const n = sql<number>`count(*)::int`;
  const [sessions, reports, participations, completed] = await Promise.all([
    count(db.select({ n }).from(surfSessions).where(and(eq(surfSessions.userId, userId), gte(surfSessions.startedAt, since)))),
    count(db.select({ n }).from(environmentalReports).where(and(eq(environmentalReports.userId, userId), gte(environmentalReports.observedAt, since)))),
    count(db.select({ n }).from(campaignParticipants).where(and(eq(campaignParticipants.userId, userId), gte(campaignParticipants.joinedAt, since)))),
    db
      .select({ category: missions.category, n })
      .from(userMissions)
      .innerJoin(missions, eq(missions.code, userMissions.missionCode))
      .where(and(eq(userMissions.userId, userId), eq(userMissions.status, "completed"), gte(userMissions.completedAt, since)))
      .groupBy(missions.category),
  ]);
  const done = (c: MissionCategory) => completed.find((r) => r.category === c)?.n ?? 0;
  return {
    environmental: sessions + reports + done("environmental"),
    learning: done("learning"),
    community: participations + done("community"),
    surf_knowledge: done("surf_knowledge"),
    smart_gear: done("smart_gear"),
  };
}

async function activeMissionCodes(db: DbOrTx, userId: string): Promise<Set<string>> {
  const rows = await db.select({ code: userMissions.missionCode }).from(userMissions).where(and(eq(userMissions.userId, userId), eq(userMissions.status, "active")));
  return new Set(rows.map((r) => r.code));
}

export async function spinsLeft(db: DbOrTx, userId: string, now = new Date()) {
  const today = startOfUtcDay(now);
  const [[{ spins }], [{ validated }], total] = await Promise.all([
    db.select({ spins: sql<number>`count(*)::int` }).from(questDraws).where(and(eq(questDraws.userId, userId), eq(questDraws.kind, "wheel"), gte(questDraws.createdAt, today))),
    db.select({ validated: sql<number>`count(*)::int` }).from(pointEvents).where(and(eq(pointEvents.userId, userId), eq(pointEvents.status, "validated"), gte(pointEvents.validatedAt, today))),
    communityValidatedPoints(db),
  ]);
  const allowance = spinAllowance(validated, jackpotEffects(jackpotState(total)).bonusSpin);
  return { allowance, used: spins, left: Math.max(0, allowance - spins) };
}

export async function currentOdds(db: DbOrTx, userId: string, now = new Date()): Promise<Odds> {
  const active = await activeMissionCodes(db, userId);
  const available = new Set(MISSIONS.filter((m) => !active.has(m.code)).map((m) => m.category));
  return wheelOdds(await recentActions(db, userId, now), available);
}

/**
 * Spins the Mission Wheel. No stake, nothing to lose: the outcome is always a
 * mission. The draw happens on the server with crypto randomness.
 */
export async function spinWheel(db: DbOrTx, userId: string, now = new Date(), uniform = randomInt(0, 1_000_000_000) / 1_000_000_000) {
  if ((await spinsLeft(db, userId, now)).left <= 0) {
    throw new ConflictError("No spins left today. Complete a mission or come back tomorrow — spins can never be bought.");
  }
  const odds = await currentOdds(db, userId, now);
  const category = drawCategory(odds, uniform);
  if (!category) throw new ConflictError("Every mission is already active. Complete one first!");
  const active = await activeMissionCodes(db, userId);
  const options = MISSIONS.filter((m) => m.category === category && !active.has(m.code));
  const mission = options[randomInt(0, options.length)];
  return db.transaction(async (tx) => {
    await tx.insert(userMissions).values({ userId, missionCode: mission.code });
    await tx.insert(questDraws).values({ userId, kind: "wheel", payload: { category, mission: mission.code, odds } });
    return { category, segment: WHEEL_CATEGORIES.indexOf(category), mission, odds };
  });
}

export async function listMyMissions(db: DbOrTx, userId: string) {
  return db
    .select({ id: userMissions.id, status: userMissions.status, assignedAt: userMissions.assignedAt, completedAt: userMissions.completedAt, code: missions.code, title: missions.title, description: missions.description, category: missions.category, points: missions.points, href: missions.href })
    .from(userMissions)
    .innerJoin(missions, eq(missions.code, userMissions.missionCode))
    .where(eq(userMissions.userId, userId))
    .orderBy(sql`case ${userMissions.status} when 'active' then 0 else 1 end`, desc(userMissions.assignedAt))
    .limit(12);
}

type Hand = { cardIds: string[]; intro: string; engine: "ai" | "rules"; flipped: string[] };

/** Today's hand of Mystery Cards (one per day), picked by the Quest Oracle from the curated deck. */
export async function todaysHand(
  db: DbOrTx,
  userId: string,
  deck: Card[],
  oracle: (input: OracleInput) => Promise<AiResult<OracleOutput>>,
  level: string,
  now = new Date(),
): Promise<{ id: string } & Hand> {
  const [existing] = await db
    .select({ id: questDraws.id, payload: questDraws.payload })
    .from(questDraws)
    .where(and(eq(questDraws.userId, userId), eq(questDraws.kind, "cards"), gte(questDraws.createdAt, startOfUtcDay(now))))
    .limit(1);
  if (existing) return { id: existing.id, ...(existing.payload as Hand) };

  const recentHands = await db
    .select({ payload: questDraws.payload })
    .from(questDraws)
    .where(and(eq(questDraws.userId, userId), eq(questDraws.kind, "cards")))
    .orderBy(desc(questDraws.createdAt))
    .limit(3);
  const seen = new Set(recentHands.flatMap((h) => (h.payload as Hand).cardIds));
  const fresh = deck.filter((c) => !seen.has(c.id));
  const candidates = (fresh.length >= 3 ? fresh : deck).map((c) => ({ id: c.id, title: c.title, kind: c.kind, category: c.category }));
  const picked = await oracle({ level, actions: await recentActions(db, userId, now), candidates });
  const hand: Hand = { cardIds: picked.data.cardIds, intro: picked.data.intro, engine: picked.engine, flipped: [] };
  const [row] = await db.insert(questDraws).values({ userId, kind: "cards", payload: hand }).returning({ id: questDraws.id });
  return { id: row.id, ...hand };
}

/** Flipping a card from today's hand counts as reading it (learning / safety missions). */
export async function flipCard(db: DbOrTx, userId: string, card: Card, now = new Date()) {
  const [hand] = await db
    .select({ id: questDraws.id, payload: questDraws.payload })
    .from(questDraws)
    .where(and(eq(questDraws.userId, userId), eq(questDraws.kind, "cards"), gte(questDraws.createdAt, startOfUtcDay(now))))
    .limit(1);
  const payload = hand?.payload as Hand | undefined;
  if (!hand || !payload?.cardIds.includes(card.id)) throw new NotFoundError("Card in today's hand");
  if (payload.flipped.includes(card.id)) return [];
  await db.update(questDraws).set({ payload: { ...payload, flipped: [...payload.flipped, card.id] } }).where(eq(questDraws.id, hand.id));
  return recordActivity(db, userId, card.kind === "safety" ? "safety_card.read" : "card.read");
}
