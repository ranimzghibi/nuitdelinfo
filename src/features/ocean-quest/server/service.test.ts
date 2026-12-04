import { beforeAll, describe, expect, it } from "vitest";
import { MISSIONS } from "@/features/gamification/domain/activity";
import { recordActivity } from "@/features/gamification/server/activity";
import { getUserProgress } from "@/features/gamification/server/queries";
import { registerUser } from "@/features/identity/server/service";
import { logSession } from "@/features/surf-sessions/server/service";
import { sessionSchema } from "@/features/surf-sessions/schema";
import { spots, userMissions } from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import { ConflictError } from "@/lib/errors";
import { questOracleTask } from "@/services/ai/modules/quest-oracle";
import { createTestDb } from "@/test/db";
import { BASE_DECK } from "../domain/deck";
import { flipCard, listMyMissions, spinWheel, todaysHand } from "./service";

const NOW = new Date("2026-12-04T10:00:00Z");
const rulesOracle = async (input: Parameters<ReturnType<typeof questOracleTask>["fallback"]>[0]) => ({ data: questOracleTask(input).fallback(input), engine: "rules" as const });

describe("Ocean Quest service", () => {
  let db: Db;
  let user: string, spotId: string;
  beforeAll(async () => {
    db = await createTestDb();
    user = (await registerUser(db, { displayName: "Amira", email: "a@q.test", password: "password-123" })).id;
    [{ id: spotId }] = await db.insert(spots).values({ name: "Yasmine", city: "Hammamet", country: "TN", lat: 36, lng: 10 }).returning({ id: spots.id });
  });

  it("spins once for free, assigns a mission, then refuses without any purchase option", async () => {
    // uniform 0.1 with uniform odds → first category (environmental)
    const spin = await spinWheel(db, user, NOW, 0.1);
    expect(spin.category).toBe("environmental");
    expect((await listMyMissions(db, user))[0]).toMatchObject({ status: "active", category: "environmental" });
    await expect(spinWheel(db, user, NOW, 0.1)).rejects.toThrow(/never be bought/);
    await expect(spinWheel(db, user, NOW, 0.1)).rejects.toBeInstanceOf(ConflictError);
  });

  it("completes the assigned mission through its app event, once", async () => {
    const [mission] = await listMyMissions(db, user);
    const trigger = MISSIONS.find((m) => m.code === mission.code)!.triggerEvent;
    const before = (await getUserProgress(db, user)).level.points;
    expect(await recordActivity(db, user, trigger)).toEqual([mission.code]);
    expect(await recordActivity(db, user, trigger)).toEqual([]);
    expect((await listMyMissions(db, user))[0].status).toBe("completed");
    expect((await getUserProgress(db, user)).level.points).toBe(before + mission.points);
  });

  it("a real session logs data and completes an active session mission", async () => {
    await db.insert(userMissions).values({ userId: user, missionCode: "env_session" }).onConflictDoNothing();
    await logSession(db, user, sessionSchema.parse({ spotId, startedAt: "2026-12-04T08:00Z", endedAt: "2026-12-04T09:00Z" }), NOW);
    expect((await listMyMissions(db, user)).find((m) => m.code === "env_session")?.status).toBe("completed");
  });

  it("deals one hand a day from the deck and counts a flip once", async () => {
    const hand = await todaysHand(db, user, BASE_DECK, rulesOracle, "beginner", NOW);
    expect(hand.cardIds).toHaveLength(3);
    expect((await todaysHand(db, user, BASE_DECK, rulesOracle, "beginner", NOW)).id).toBe(hand.id);
    const card = BASE_DECK.find((c) => c.id === hand.cardIds[0])!;
    await flipCard(db, user, card, NOW);
    expect(await flipCard(db, user, card, NOW)).toEqual([]);
    const notInHand = BASE_DECK.find((c) => !hand.cardIds.includes(c.id))!;
    await expect(flipCard(db, user, notInHand, NOW)).rejects.toThrow();
  });

  it("the oracle guard only allows cards from the deck", () => {
    const task = questOracleTask({ level: "beginner", actions: { environmental: 0, learning: 0, community: 0, surf_knowledge: 0, smart_gear: 0 }, candidates: BASE_DECK.slice(0, 5).map((c) => ({ id: c.id, title: c.title, kind: c.kind, category: c.category })) });
    expect(task.guard!({ cardIds: ["made-up", BASE_DECK[0].id, BASE_DECK[1].id], intro: "Flip!" }, task.input)).toBe("card not in the deck");
    expect(task.guard!({ cardIds: BASE_DECK.slice(0, 3).map((c) => c.id), intro: "Win 100 points" }, task.input)).toBe("intro contains figures");
    expect(task.guard!(task.fallback(task.input), task.input)).toBeNull();
  });
});
