import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./identity";

export const pointSource = pgEnum("point_source", [
  "session_logged",
  "report_submitted",
  "report_confirmation",
  "campaign_attendance",
  "campaign_organized",
  "challenge_joined",
  "mission_completed",
]);

export const pointStatus = pgEnum("point_status", ["pending", "validated", "rejected"]);

export type PointMeta = { tags?: string[]; campaignType?: string; hasPhoto?: boolean };

/** Append-only engagement ledger. Only `validated` rows count anywhere. */
export const pointEvents = pgTable(
  "point_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Group credited for leaderboards (set when the action happened in a group context). */
    groupId: uuid("group_id"),
    source: pointSource("source").notNull(),
    refId: text("ref_id").notNull(),
    points: integer("points").notNull(),
    status: pointStatus("status").notNull().default("pending"),
    meta: jsonb("meta").$type<PointMeta>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    validatedAt: timestamp("validated_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("point_events_once_uq").on(t.userId, t.source, t.refId),
    index("point_events_status_created_idx").on(t.status, t.createdAt),
    index("point_events_group_idx").on(t.groupId).where(sql`${t.groupId} is not null`),
  ],
);

export const badges = pgTable("badges", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
});

export const userBadges = pgTable(
  "user_badges",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    badgeCode: text("badge_code")
      .notNull()
      .references(() => badges.code, { onDelete: "cascade" }),
    awardedAt: timestamp("awarded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.badgeCode] })],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_unread_idx").on(t.userId, t.readAt)],
);
