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
import { timestamps, users } from "./identity";
import { spots } from "./spots";

export const waveSize = pgEnum("wave_size", ["flat", "small", "medium", "big"]);
export const windKind = pgEnum("wind_kind", ["none", "offshore", "cross", "onshore"]);
export const waterClarity = pgEnum("water_clarity", ["clear", "murky", "discolored"]);

/** Surf / water session as tracked by Surfrider (brief: date, start, end, duration, attendance, products). */
export const surfSessions = pgTable(
  "surf_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    spotId: uuid("spot_id")
      .notNull()
      .references(() => spots.id, { onDelete: "restrict" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    waveSize: waveSize("wave_size"),
    wind: windKind("wind"),
    waterClarity: waterClarity("water_clarity"),
    conditionsNote: text("conditions_note").notNull().default(""),
    peopleEstimate: integer("people_estimate"),
    activities: text("activities").array().notNull().default(sql`'{}'::text[]`),
    swimmers: integer("swimmers"),
    practitioners: integer("practitioners"),
    boatsFishing: integer("boats_fishing"),
    boatsLeisure: integer("boats_leisure"),
    boatsSailing: integer("boats_sailing"),
    productsUsed: text("products_used").array().notNull().default(sql`'{}'::text[]`),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("surf_sessions_user_idx").on(t.userId),
    index("surf_sessions_spot_started_idx").on(t.spotId, t.startedAt),
    check("surf_sessions_order_ck", sql`${t.endedAt} > ${t.startedAt}`),
    check("surf_sessions_duration_ck", sql`${t.durationMinutes} between 1 and 720`),
  ],
);

export const reportCategory = pgEnum("report_category", [
  "beach_litter",
  "floating_litter",
  "polluted_water",
  "bad_smell",
  "other",
]);
export const reportStatus = pgEnum("report_status", ["unverified", "community_confirmed", "organizer_verified"]);

/** Community visual observation — never a water-quality analysis. */
export const environmentalReports = pgTable(
  "environmental_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Kept (anonymised) if the reporter deletes their account: it is community data.
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    spotId: uuid("spot_id").references(() => spots.id, { onDelete: "set null" }),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    category: reportCategory("category").notNull(),
    description: text("description").notNull(),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull(),
    photo: text("photo"),
    hazardous: boolean("hazardous").notNull().default(false),
    status: reportStatus("status").notNull().default("unverified"),
    verifiedBy: uuid("verified_by").references(() => users.id, { onDelete: "set null" }),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("reports_observed_idx").on(t.observedAt),
    index("reports_spot_idx").on(t.spotId),
    index("reports_category_idx").on(t.category),
    check("reports_lat_ck", sql`${t.lat} between -90 and 90`),
    check("reports_lng_ck", sql`${t.lng} between -180 and 180`),
  ],
);

export const reportConfirmations = pgTable(
  "report_confirmations",
  {
    reportId: uuid("report_id")
      .notNull()
      .references(() => environmentalReports.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.reportId, t.userId] })],
);
