import { and, desc, eq, gte, isNotNull, sql } from "drizzle-orm";
import { badges, groups, notifications, pointEvents, profiles, userBadges } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { levelFor, type LevelInfo } from "../domain/rules";

export type UserProgress = {
  level: LevelInfo;
  pendingPoints: number;
  badges: Array<{ code: string; name: string; description: string; icon: string; awardedAt: Date }>;
};

export async function getUserProgress(db: DbOrTx, userId: string): Promise<UserProgress> {
  const [totals] = await db
    .select({
      validated: sql<number>`coalesce(sum(${pointEvents.points}) filter (where ${pointEvents.status} = 'validated'), 0)::int`,
      pending: sql<number>`coalesce(sum(${pointEvents.points}) filter (where ${pointEvents.status} = 'pending'), 0)::int`,
    })
    .from(pointEvents)
    .where(eq(pointEvents.userId, userId));
  const owned = await db
    .select({
      code: badges.code,
      name: badges.name,
      description: badges.description,
      icon: badges.icon,
      awardedAt: userBadges.awardedAt,
    })
    .from(userBadges)
    .innerJoin(badges, eq(badges.code, userBadges.badgeCode))
    .where(eq(userBadges.userId, userId))
    .orderBy(userBadges.awardedAt);
  return { level: levelFor(totals.validated), pendingPoints: totals.pending, badges: owned };
}

export async function listNotifications(db: DbOrTx, userId: string, limit = 10) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function countUnread(db: DbOrTx, userId: string): Promise<number> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), sql`${notifications.readAt} is null`));
  return count;
}

function weekStart(now: Date): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d;
}

/** Weekly leaderboard of validated points (users). */
export async function weeklyUserLeaderboard(db: DbOrTx, now = new Date(), limit = 10) {
  const total = sql<number>`sum(${pointEvents.points})::int`;
  return db
    .select({ userId: pointEvents.userId, name: profiles.displayName, avatar: profiles.avatar, points: total })
    .from(pointEvents)
    .innerJoin(profiles, eq(profiles.id, pointEvents.userId))
    .where(and(eq(pointEvents.status, "validated"), gte(pointEvents.validatedAt, weekStart(now))))
    .groupBy(pointEvents.userId, profiles.displayName, profiles.avatar)
    .orderBy(desc(total))
    .limit(limit);
}

/** Weekly leaderboard of validated points earned in a group context. */
export async function weeklyGroupLeaderboard(db: DbOrTx, now = new Date(), limit = 10) {
  const total = sql<number>`sum(${pointEvents.points})::int`;
  return db
    .select({ groupId: groups.id, name: groups.name, slug: groups.slug, points: total })
    .from(pointEvents)
    .innerJoin(groups, eq(groups.id, pointEvents.groupId))
    .where(
      and(eq(pointEvents.status, "validated"), isNotNull(pointEvents.groupId), gte(pointEvents.validatedAt, weekStart(now))),
    )
    .groupBy(groups.id, groups.name, groups.slug)
    .orderBy(desc(total))
    .limit(limit);
}

/** Community Jackpot: all validated points ever earned by the community. */
export async function communityValidatedPoints(db: DbOrTx): Promise<number> {
  const [{ total }] = await db
    .select({ total: sql<number>`coalesce(sum(${pointEvents.points}), 0)::int` })
    .from(pointEvents)
    .where(eq(pointEvents.status, "validated"));
  return total;
}
