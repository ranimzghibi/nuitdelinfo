import { eq, inArray, sql } from "drizzle-orm";
import { hashPassword } from "@/lib/auth/password";
import { campaigns, challenges, environmentalReports, groups, profiles, spots, users } from "../schema";
import type { Db } from "../types";
import { seedCampaigns } from "./campaigns";
import { seedChallenges } from "./challenges";
import { DEMO_PASSWORD, DEMO_USERS } from "./demo-accounts";
import { seedGroups } from "./groups";
import { seedObservations } from "./observations";
import { SEED_SPOTS, type SpotKey } from "./spots";

export type SeedContext = {
  db: Db;
  now: Date;
  userIds: Record<string, string>;
  spotIds: Record<SpotKey, string>;
  groupIds: Record<string, string>;
};

async function isEmpty(db: Db, table: typeof users): Promise<boolean> {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(table);
  return count === 0;
}

const hasDemoGroups = async (db: Db) =>
  (await db.select({ id: groups.id }).from(groups).where(eq(groups.slug, "hammamet-ocean-guardians"))).length > 0;
const hasDemoCampaigns = async (db: Db) =>
  (await db.select({ id: campaigns.id }).from(campaigns).where(eq(campaigns.isDemo, true)).limit(1)).length > 0;
const hasDemoChallenges = async (db: Db) =>
  (await db.select({ id: challenges.id }).from(challenges).where(eq(challenges.isDemo, true)).limit(1)).length > 0;
const hasDemoObservations = async (db: Db) =>
  (await db.select({ id: environmentalReports.id }).from(environmentalReports).where(eq(environmentalReports.isDemo, true)).limit(1)).length > 0;

async function seedBase(db: Db): Promise<void> {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  await db.transaction(async (tx) => {
    await tx.insert(spots).values(SEED_SPOTS.map((s) => ({ name: s.name, city: s.city, country: s.country, lat: s.lat, lng: s.lng }))).onConflictDoNothing();
    const spotRows = await tx.select({ id: spots.id, name: spots.name }).from(spots);
    const spotId = (name: string) => spotRows.find((r) => r.name === name)?.id ?? null;
    for (const demo of DEMO_USERS) {
      const [user] = await tx.insert(users).values({ email: demo.email, passwordHash }).returning({ id: users.id });
      await tx.insert(profiles).values({
        id: user.id,
        displayName: demo.name,
        avatar: demo.avatar,
        gearLevel: demo.gearLevel,
        homeSpotId: spotId(demo.key === "marc" || demo.key === "ines" ? "Côte des Basques" : "Yasmine Hammamet Beach"),
      });
    }
  });
}

async function loadContext(db: Db, now: Date): Promise<SeedContext | null> {
  const userRows = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(inArray(users.email, DEMO_USERS.map((u) => u.email)));
  if (userRows.length !== DEMO_USERS.length) return null; // demo users removed: skip demo content
  const spotRows = await db.select({ id: spots.id, name: spots.name }).from(spots);
  const groupRows = await db.select({ id: groups.id, slug: groups.slug }).from(groups);
  return {
    db,
    now,
    userIds: Object.fromEntries(DEMO_USERS.map((u) => [u.key, userRows.find((r) => r.email === u.email)!.id])),
    spotIds: Object.fromEntries(SEED_SPOTS.map((s) => [s.key, spotRows.find((r) => r.name === s.name)?.id ?? ""])) as Record<SpotKey, string>,
    groupIds: Object.fromEntries(groupRows.map((g) => [g.slug, g.id])),
  };
}

/**
 * Demo data, seeded per module: each step only runs while its own demo content
 * is missing, so new modules add their demo data to an existing dev database.
 * Steps go through the real services, so demo data obeys the same rules.
 */
export async function seedIfEmpty(db: Db, now = new Date()): Promise<void> {
  if (await isEmpty(db, users)) await seedBase(db);
  let ctx = await loadContext(db, now);
  if (!ctx) return;
  if (!(await hasDemoGroups(db))) {
    await seedGroups(ctx);
    ctx = (await loadContext(db, now))!;
  }
  if (!(await hasDemoCampaigns(db))) await seedCampaigns(ctx);
  if (!(await hasDemoObservations(db))) await seedObservations(ctx);
  if (!(await hasDemoChallenges(db))) await seedChallenges(ctx);
}
