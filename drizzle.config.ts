import { defineConfig } from "drizzle-kit";

/**
 * `npm run db:generate` creates SQL migrations from the schema.
 * `npm run db:migrate` applies them to DATABASE_URL (e.g. Supabase Postgres).
 * Local PGlite needs neither: the app migrates and seeds itself on start.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema/index.ts",
  out: "./drizzle",
  ...(process.env.DATABASE_URL ? { dbCredentials: { url: process.env.DATABASE_URL } } : {}),
});
