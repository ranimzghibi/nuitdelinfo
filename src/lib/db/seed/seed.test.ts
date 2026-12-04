import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "@/test/db";
import { campaignImpactReports, campaigns, groups, users } from "../schema";
import type { Db } from "../types";
import { seedIfEmpty } from "./index";

const count = async (db: Db, table: typeof users | typeof groups | typeof campaigns) =>
  (await db.select({ n: sql<number>`count(*)::int` }).from(table))[0].n;

describe("demo seed", () => {
  let db: Db;
  beforeAll(async () => {
    db = await createTestDb();
    await seedIfEmpty(db);
  });

  it("creates users, groups and campaigns through the real services", async () => {
    expect(await count(db, users)).toBe(6);
    expect(await count(db, groups)).toBe(3);
    expect(await count(db, campaigns)).toBe(6);
  });

  it("covers verified, declared, ongoing and upcoming campaigns, all flagged as demo", async () => {
    const reports = await db.select({ status: campaignImpactReports.status, isDemo: campaignImpactReports.isDemo }).from(campaignImpactReports);
    expect(reports.map((r) => r.status).sort()).toEqual(["declared", "verified"]);
    expect(reports.every((r) => r.isDemo)).toBe(true);
    const rows = await db.select({ isDemo: campaigns.isDemo, startsAt: campaigns.startsAt }).from(campaigns);
    expect(rows.every((r) => r.isDemo)).toBe(true);
    expect(rows.filter((r) => r.startsAt > new Date()).length).toBe(3);
  });

  it("is idempotent", async () => {
    await seedIfEmpty(db);
    expect(await count(db, campaigns)).toBe(6);
  });
});

describe("demo observations", () => {
  it("seeds sessions and reports in several states", async () => {
    const db = await createTestDb();
    await seedIfEmpty(db);
    const { environmentalReports, surfSessions } = await import("../schema");
    const reports = await db.select({ status: environmentalReports.status }).from(environmentalReports);
    const sessions = await db.select({ id: surfSessions.id }).from(surfSessions);
    expect(reports.length).toBe(14);
    expect(new Set(reports.map((r) => r.status))).toEqual(new Set(["unverified", "community_confirmed", "organizer_verified"]));
    expect(sessions.length).toBeGreaterThanOrEqual(18); // capped at 3 points/day, but sessions are all stored
  });
});

describe("demo challenges", () => {
  it("seeds live, finished (frozen), open and pending challenges", async () => {
    const db = await createTestDb();
    await seedIfEmpty(db);
    const { challenges, challengeParticipants } = await import("../schema");
    const rows = await db.select({ results: challenges.results, open: challenges.openToCommunity }).from(challenges);
    const invites = await db.select({ status: challengeParticipants.status }).from(challengeParticipants);
    expect(rows).toHaveLength(4);
    expect(rows.filter((r) => r.results !== null)).toHaveLength(1);
    expect(rows.some((r) => r.open)).toBe(true);
    expect(invites.some((i) => i.status === "invited")).toBe(true);
  });
});
