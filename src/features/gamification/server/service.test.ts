import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { registerUser } from "@/features/identity/server/service";
import { badges, notifications } from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import { createTestDb } from "@/test/db";
import { BADGES } from "../domain/badges";
import { communityValidatedPoints, getUserProgress } from "./queries";
import { recordEvent, rejectEvent, validateEvent } from "./service";

describe("gamification ledger", () => {
  let db: Db;
  let userId: string;

  beforeAll(async () => {
    db = await createTestDb();
    ({ id: userId } = await registerUser(db, { displayName: "Amira", email: "amira@ocean.test", password: "password-123" }));
  });

  it("ships the badge catalogue in the migration, in sync with the domain", async () => {
    const rows = await db.select().from(badges);
    expect(rows.map((r) => r.code).sort()).toEqual(BADGES.map((b) => b.code).sort());
  });

  it("validates low-value events immediately and awards First Wave", async () => {
    expect(await recordEvent(db, { userId, source: "session_logged", refId: "s1" })).toBe("validated");
    const progress = await getUserProgress(db, userId);
    expect(progress.level.points).toBe(5);
    expect(progress.badges.map((b) => b.code)).toEqual(["first_wave"]);
  });

  it("is idempotent per (user, source, ref)", async () => {
    expect(await recordEvent(db, { userId, source: "session_logged", refId: "s1" })).toBeNull();
    expect((await getUserProgress(db, userId)).level.points).toBe(5);
  });

  it("drops events beyond the daily cap", async () => {
    await recordEvent(db, { userId, source: "session_logged", refId: "s2" });
    await recordEvent(db, { userId, source: "session_logged", refId: "s3" });
    expect(await recordEvent(db, { userId, source: "session_logged", refId: "s4" })).toBeNull();
    expect((await getUserProgress(db, userId)).level.points).toBe(15);
  });

  it("keeps verified-only events pending until someone validates them", async () => {
    await recordEvent(db, { userId, source: "report_submitted", refId: "r1", meta: { hasPhoto: true } });
    let progress = await getUserProgress(db, userId);
    expect(progress.level.points).toBe(15);
    expect(progress.pendingPoints).toBe(15);

    expect(await validateEvent(db, { userId, source: "report_submitted", refId: "r1" })).toBe(true);
    expect(await validateEvent(db, { userId, source: "report_submitted", refId: "r1" })).toBe(false);
    progress = await getUserProgress(db, userId);
    expect(progress.level.points).toBe(30);
    expect(progress.pendingPoints).toBe(0);

    const inbox = await db.select().from(notifications).where(eq(notifications.userId, userId));
    expect(inbox.some((n) => n.title.startsWith("+15 points"))).toBe(true);
  });

  it("never counts rejected events, including in the community jackpot", async () => {
    await recordEvent(db, { userId, source: "report_submitted", refId: "r2" });
    await rejectEvent(db, { userId, source: "report_submitted", refId: "r2" });
    expect((await getUserProgress(db, userId)).pendingPoints).toBe(0);
    expect(await communityValidatedPoints(db)).toBe(30);
  });
});
