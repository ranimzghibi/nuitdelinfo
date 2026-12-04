import { and, eq, gte, sql } from "drizzle-orm";
import { notifications, pointEvents, userBadges, type PointMeta } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { BADGES, earnedBadges, type LedgerFact } from "../domain/badges";
import { pointsFor, POINT_RULES, type PointSource } from "../domain/rules";

export type RecordInput = {
  userId: string;
  source: PointSource;
  refId: string;
  groupId?: string | null;
  meta?: PointMeta;
  missionPoints?: number;
};

function startOfUtcDay(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Records an engagement event (idempotent per user/source/ref).
 * Over the daily cap the event is dropped: volume never beats quality.
 * Returns the stored status, or null when nothing was recorded.
 */
export async function recordEvent(db: DbOrTx, input: RecordInput, now = new Date()) {
  const rule = POINT_RULES[input.source];
  if (rule.dailyCap !== null) {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(pointEvents)
      .where(
        and(
          eq(pointEvents.userId, input.userId),
          eq(pointEvents.source, input.source),
          gte(pointEvents.createdAt, startOfUtcDay(now)),
        ),
      );
    if (count >= rule.dailyCap) return null;
  }
  const status = rule.autoValidate ? "validated" : "pending";
  const [row] = await db
    .insert(pointEvents)
    .values({
      userId: input.userId,
      groupId: input.groupId ?? null,
      source: input.source,
      refId: input.refId,
      points: pointsFor(input.source, input.meta, input.missionPoints),
      status,
      meta: input.meta ?? {},
      validatedAt: status === "validated" ? now : null,
    })
    .onConflictDoNothing()
    .returning({ status: pointEvents.status });
  if (row?.status === "validated") await evaluateBadges(db, input.userId);
  return row?.status ?? null;
}

/** pending → validated. Callers must have checked that the validator is not the beneficiary. */
export async function validateEvent(
  db: DbOrTx,
  key: { userId: string; source: PointSource; refId: string },
  updates: { meta?: PointMeta; groupId?: string | null } = {},
) {
  const [row] = await db
    .update(pointEvents)
    .set({ status: "validated", validatedAt: new Date(), ...updates })
    .where(
      and(
        eq(pointEvents.userId, key.userId),
        eq(pointEvents.source, key.source),
        eq(pointEvents.refId, key.refId),
        eq(pointEvents.status, "pending"),
      ),
    )
    .returning({ points: pointEvents.points });
  if (!row) return false;
  await notify(db, key.userId, {
    kind: "points",
    title: `+${row.points} points — ${POINT_RULES[key.source].label}`,
  });
  await evaluateBadges(db, key.userId);
  return true;
}

export async function rejectEvent(db: DbOrTx, key: { userId: string; source: PointSource; refId: string }) {
  await db
    .update(pointEvents)
    .set({ status: "rejected" })
    .where(
      and(
        eq(pointEvents.userId, key.userId),
        eq(pointEvents.source, key.source),
        eq(pointEvents.refId, key.refId),
        eq(pointEvents.status, "pending"),
      ),
    );
}

/** Awards newly earned badges from the validated ledger and notifies the user. */
export async function evaluateBadges(db: DbOrTx, userId: string): Promise<string[]> {
  const rows = await db
    .select({ source: pointEvents.source, meta: pointEvents.meta })
    .from(pointEvents)
    .where(and(eq(pointEvents.userId, userId), eq(pointEvents.status, "validated")));
  const facts: LedgerFact[] = rows.map((r) => ({
    source: r.source,
    campaignType: r.meta.campaignType,
    tags: r.meta.tags,
  }));
  const earned = earnedBadges(facts);
  if (earned.length === 0) return [];
  const inserted = await db
    .insert(userBadges)
    .values(earned.map((badgeCode) => ({ userId, badgeCode })))
    .onConflictDoNothing()
    .returning({ code: userBadges.badgeCode });
  for (const { code } of inserted) {
    const badge = BADGES.find((b) => b.code === code);
    if (badge) await notify(db, userId, { kind: "badge", title: `Badge unlocked: ${badge.name}`, body: badge.description, href: "/me" });
  }
  return inserted.map((r) => r.code);
}

export async function notify(
  db: DbOrTx,
  userId: string,
  n: { kind: string; title: string; body?: string; href?: string },
): Promise<void> {
  await db.insert(notifications).values({ userId, ...n });
}

export async function markNotificationsRead(db: DbOrTx, userId: string): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), sql`${notifications.readAt} is null`));
}
