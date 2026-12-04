import { sql } from "drizzle-orm";
import { index, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { spots } from "./spots";

export const gearLevel = pgEnum("gear_level", ["beginner", "intermediate", "expert"]);

/** Themed avatars: marine "chips" used across the app (casino + ocean). */
export const avatarKind = pgEnum("avatar_kind", [
  "turtle",
  "fish",
  "shell",
  "shrimp",
  "anchor",
  "sailboat",
  "waves",
  "sun",
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Credentials only. Kept apart from `profiles` so a future Supabase Auth swap maps profiles.id = auth.users.id. */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("users_email_lower_uq").on(sql`lower(${t.email})`)],
);

export const profiles = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  avatar: avatarKind("avatar").notNull().default("turtle"),
  homeSpotId: uuid("home_spot_id").references(() => spots.id, { onDelete: "set null" }),
  gearLevel: gearLevel("gear_level").notNull().default("beginner"),
  ...timestamps,
});

/** Opaque session tokens; only the SHA-256 of the token is stored. */
export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("auth_sessions_user_idx").on(t.userId)],
);

export { timestamps };
