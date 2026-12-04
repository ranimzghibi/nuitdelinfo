import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { groups } from "./groups";
import { timestamps, users } from "./identity";
import { spots } from "./spots";

export const campaignType = pgEnum("campaign_type", [
  "beach_cleanup",
  "awareness",
  "community_surf_day",
  "waste_reduction",
  "educational",
]);
export const campaignStatus = pgEnum("campaign_status", ["published", "completed", "cancelled"]);
export const goalUnit = pgEnum("goal_unit", ["participants", "bags", "kg", "people_reached", "actions"]);
export const participantStatus = pgEnum("participant_status", ["registered", "attended", "no_show"]);
export const updateKind = pgEnum("update_kind", ["launch", "preparation", "update", "result", "photos", "upcoming"]);
export const impactStatus = pgEnum("impact_status", ["declared", "verified"]);

export const campaigns = pgTable(
  "campaigns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    objective: text("objective").notNull(),
    type: campaignType("type").notNull(),
    spotId: uuid("spot_id")
      .notNull()
      .references(() => spots.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    maxParticipants: integer("max_participants").notNull(),
    goalTarget: integer("goal_target").notNull(),
    goalUnit: goalUnit("goal_unit").notNull(),
    coverImage: text("cover_image").notNull().default("preset:waves"),
    status: campaignStatus("status").notNull().default("published"),
    safetyAckAt: timestamp("safety_ack_at", { withTimezone: true }),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("campaigns_status_starts_idx").on(t.status, t.startsAt),
    index("campaigns_group_idx").on(t.groupId),
    check("campaigns_capacity_ck", sql`${t.maxParticipants} between 1 and 500`),
    check("campaigns_duration_ck", sql`${t.durationMinutes} between 15 and 1440`),
    check("campaigns_goal_ck", sql`${t.goalTarget} > 0`),
  ],
);

export const campaignParticipants = pgTable(
  "campaign_participants",
  {
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: participantStatus("status").notNull().default("registered"),
    attendanceMarkedBy: uuid("attendance_marked_by").references(() => users.id, { onDelete: "set null" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.campaignId, t.userId] }), index("campaign_participants_user_idx").on(t.userId)],
);

export const campaignUpdates = pgTable(
  "campaign_updates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    kind: updateKind("kind").notNull(),
    body: text("body").notNull(),
    image: text("image"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("campaign_updates_created_idx").on(t.createdAt), index("campaign_updates_campaign_idx").on(t.campaignId)],
);

export const campaignImpactReports = pgTable(
  "campaign_impact_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campaignId: uuid("campaign_id")
      .notNull()
      .unique()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    participantsPresent: integer("participants_present").notNull(),
    bagsCollected: integer("bags_collected"),
    estimatedKg: doublePrecision("estimated_kg"),
    peopleReached: integer("people_reached"),
    wasteCategories: text("waste_categories").array().notNull().default(sql`'{}'::text[]`),
    beforeImage: text("before_image"),
    afterImage: text("after_image"),
    comment: text("comment").notNull().default(""),
    status: impactStatus("status").notNull().default("declared"),
    declaredBy: uuid("declared_by").references(() => users.id, { onDelete: "set null" }),
    verifiedBy: uuid("verified_by").references(() => users.id, { onDelete: "set null" }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    // Two-person rule, enforced by the database as well as the service.
    check("impact_two_person_ck", sql`${t.verifiedBy} is null or ${t.verifiedBy} <> ${t.declaredBy}`),
    check("impact_non_negative_ck", sql`${t.participantsPresent} >= 0 and coalesce(${t.bagsCollected}, 0) >= 0 and coalesce(${t.estimatedKg}, 0) >= 0`),
  ],
);
