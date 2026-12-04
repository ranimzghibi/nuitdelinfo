import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { environmentalReports, surfSessions } from "@/lib/db/schema";
import { seedIfEmpty } from "@/lib/db/seed";
import type { Db } from "@/lib/db/types";
import { createTestDb } from "@/test/db";
import { getCategoryBreakdown, getImpactSplit, getTopSpots, getTotals, getWeeklyActivity } from "./queries";

describe("dashboard aggregates", () => {
  let db: Db;
  beforeAll(async () => {
    db = await createTestDb();
    await seedIfEmpty(db);
  });

  it("match direct counts of the underlying rows", async () => {
    const totals = await getTotals(db);
    const [{ n: sessions }] = await db.select({ n: sql<number>`count(*)::int` }).from(surfSessions);
    const [{ n: reports }] = await db.select({ n: sql<number>`count(*)::int` }).from(environmentalReports);
    expect(totals.sessions).toBe(sessions);
    expect(totals.observations).toBe(reports);
    expect(totals.confirmedObservations).toBeLessThan(reports);
    expect(totals.demoRows).toBe(sessions + reports);
  });

  it("keeps verified and declared impact apart", async () => {
    const split = await getImpactSplit(db);
    expect(split.find((s) => s.status === "verified")).toMatchObject({ reports: 1, bags: 14 });
    expect(split.find((s) => s.status === "declared")).toMatchObject({ reports: 1, bags: 6 });
  });

  it("zero-fills weekly activity and ranks categories and spots", async () => {
    const weeks = await getWeeklyActivity(db, 8);
    expect(weeks).toHaveLength(8);
    expect(weeks.reduce((a, w) => a + w.observations, 0)).toBeGreaterThan(0);
    const categories = await getCategoryBreakdown(db);
    expect(categories.reduce((a, c) => a + c.count, 0)).toBe(14);
    const top = await getTopSpots(db, 3);
    expect(top[0].sessions).toBeGreaterThan(0);
    expect(top[0].reports).toBeGreaterThan(0);
    expect(top[0].sessions + top[0].reports).toBeGreaterThanOrEqual(top[1].sessions + top[1].reports);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(surfSessions).where(sql`${surfSessions.spotId} = ${top[0].id}`);
    expect(top[0].sessions).toBe(n);
  });
});
