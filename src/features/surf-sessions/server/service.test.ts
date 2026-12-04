import { beforeAll, describe, expect, it } from "vitest";
import { getUserProgress } from "@/features/gamification/server/queries";
import { registerUser } from "@/features/identity/server/service";
import { spots } from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import { ForbiddenError, ValidationError } from "@/lib/errors";
import { createTestDb } from "@/test/db";
import { durationMinutes, formatDuration } from "../domain";
import { sessionSchema } from "../schema";
import { deleteSession, listMySessions, logSession, mySessionTotals } from "./service";

const NOW = new Date("2026-12-03T18:00:00Z");

describe("session domain", () => {
  it("computes duration and formats it as hh:mm (Surfrider format)", () => {
    expect(durationMinutes(new Date("2026-12-03T08:00Z"), new Date("2026-12-03T09:35Z"))).toBe(95);
    expect(durationMinutes(new Date("2026-12-03T09:00Z"), new Date("2026-12-03T08:00Z"))).toBeNull();
    expect(formatDuration(95)).toBe("01:35");
  });

  it("rejects an end before the start and sessions over 12 hours", () => {
    const base = { spotId: crypto.randomUUID(), startedAt: "2026-12-03T10:00Z" };
    expect(sessionSchema.safeParse({ ...base, endedAt: "2026-12-03T09:00Z" }).success).toBe(false);
    expect(sessionSchema.safeParse({ ...base, endedAt: "2026-12-03T23:30Z" }).success).toBe(false);
    expect(sessionSchema.safeParse({ ...base, endedAt: "2026-12-03T11:30Z", "activities": ["surf"] }).success).toBe(true);
  });
});

describe("surf session service", () => {
  let db: Db;
  let surfer: string, other: string, spotId: string;

  beforeAll(async () => {
    db = await createTestDb();
    surfer = (await registerUser(db, { displayName: "Marc", email: "marc@s.test", password: "password-123" })).id;
    other = (await registerUser(db, { displayName: "Sami", email: "sami@s.test", password: "password-123" })).id;
    [{ id: spotId }] = await db.insert(spots).values({ name: "Côte des Basques", city: "Biarritz", country: "France", lat: 43.4, lng: -1.5 }).returning({ id: spots.id });
  });

  const input = (start: string, end: string) =>
    sessionSchema.parse({ spotId, startedAt: start, endedAt: end, activities: ["surf"], productsUsed: ["sunscreen"], swimmers: "4" });

  it("logs a session, computes its duration and awards capped points", async () => {
    await logSession(db, surfer, input("2026-12-03T08:00Z", "2026-12-03T09:30Z"), NOW);
    expect(await mySessionTotals(db, surfer)).toEqual({ sessions: 1, minutes: 90, spots: 1 });
    expect((await getUserProgress(db, surfer)).level.points).toBe(5);
  });

  it("refuses sessions that have not happened yet", async () => {
    await expect(logSession(db, surfer, input("2026-12-04T08:00Z", "2026-12-04T09:00Z"), NOW)).rejects.toBeInstanceOf(ValidationError);
  });

  it("only lets the owner delete a session", async () => {
    const [mine] = await listMySessions(db, surfer);
    await expect(deleteSession(db, other, mine.id)).rejects.toBeInstanceOf(ForbiddenError);
    await deleteSession(db, surfer, mine.id);
    expect(await listMySessions(db, surfer)).toHaveLength(0);
  });
});
