import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { users } from "./identity";

export const missionCategory = pgEnum("mission_category", ["environmental", "learning", "community", "surf_knowledge", "smart_gear"]);
export const missionStatus = pgEnum("mission_status", ["active", "completed"]);
export const drawKind = pgEnum("draw_kind", ["wheel", "cards"]);

/** Mission catalogue (reference data shipped in the migration). */
export const missions = pgTable("missions", {
  code: text("code").primaryKey(),
  category: missionCategory("category").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  /** App event that completes the mission (see gamification/domain/activity.ts). */
  triggerEvent: text("trigger_event").notNull(),
  points: integer("points").notNull(),
  href: text("href").notNull(),
});

export const userMissions = pgTable(
  "user_missions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    missionCode: text("mission_code")
      .notNull()
      .references(() => missions.code, { onDelete: "cascade" }),
    status: missionStatus("status").notNull().default("active"),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("user_missions_user_idx").on(t.userId, t.status),
    uniqueIndex("user_missions_one_active_uq").on(t.userId, t.missionCode).where(sql`${t.status} = 'active'`),
  ],
);

/** Wheel spins and card hands, for daily allowances and to avoid repeats. */
export const questDraws = pgTable(
  "quest_draws",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: drawKind("kind").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("quest_draws_user_created_idx").on(t.userId, t.createdAt)],
);
