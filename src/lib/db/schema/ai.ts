import { index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const aiEngine = pgEnum("ai_engine", ["ai", "rules"]);

/** Stored generations: reuse identical requests and keep an audit trail (no user identifiers). */
export const aiGenerations = pgTable(
  "ai_generations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    module: text("module").notNull(),
    inputHash: text("input_hash").notNull(),
    engine: aiEngine("engine").notNull(),
    model: text("model"),
    output: jsonb("output").notNull(),
    latencyMs: integer("latency_ms").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_generations_lookup_idx").on(t.module, t.inputHash)],
);
