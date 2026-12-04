import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { groups } from "./groups";
import { timestamps, users } from "./identity";

export const challengeTemplate = pgEnum("challenge_template", [
  "beach_guardians",
  "plastic_awareness",
  "ocean_explorer",
  "community_impact",
]);
export const challengeResponse = pgEnum("challenge_response", ["invited", "accepted", "declined"]);

export type FrozenResults = {
  finalizedAt: string;
  standings: Array<{ groupId: string; name: string; score: number; rank: number }>;
  collective: { attendedCleanups: number; verifiedAwarenessActions: number; documentedSpots: number; campaignsAssessed: number };
};

export const challenges = pgTable(
  "challenges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    template: challengeTemplate("template").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    hostGroupId: uuid("host_group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    openToCommunity: boolean("open_to_community").notNull().default(false),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    goalTarget: integer("goal_target").notNull(),
    /** Frozen at the end date; never recomputed afterwards. */
    results: jsonb("results").$type<FrozenResults>(),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("challenges_period_idx").on(t.startsAt, t.endsAt),
    check("challenges_period_ck", sql`${t.endsAt} > ${t.startsAt}`),
    check("challenges_goal_ck", sql`${t.goalTarget} > 0`),
  ],
);

export const challengeParticipants = pgTable(
  "challenge_participants",
  {
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    status: challengeResponse("status").notNull().default("invited"),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.challengeId, t.groupId] }), index("challenge_participants_group_idx").on(t.groupId)],
);
