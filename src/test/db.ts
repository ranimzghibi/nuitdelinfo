import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { applyMigrations } from "@/lib/db/migrations";
import * as schema from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";

/** Fresh in-memory Postgres with all migrations applied: real SQL, no shared state. */
export async function createTestDb(): Promise<Db> {
  const db = drizzle({ client: new PGlite(), schema }) as unknown as Db;
  await applyMigrations(db);
  return db;
}
