import "server-only";
import { readFileSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { io } from "next/cache";
import * as schema from "./schema";
import type { Db } from "./types";

export const MIGRATIONS_FOLDER = path.join(/* turbopackIgnore: true */ process.cwd(), "drizzle");

export function dataDir(): string {
  if (process.env.DATA_DIR) return path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR);
  // Vercel's filesystem is read-only except the temp directory. There, without
  // DATABASE_URL, the embedded database is per-instance and temporary (demo only).
  if (process.env.VERCEL) return path.join(tmpdir(), "ocean-pulse");
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), ".data");
}

type Handle = { db: Db; migrate: () => Promise<void> };

async function openPglite(): Promise<Handle> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = path.join(dataDir(), "pglite");
  if (process.env.VERCEL && !process.env.DATA_DIR) {
    console.warn(`[db] DATABASE_URL is not set: temporary PGlite in ${dir}; data is lost when this instance stops.`);
  }
  mkdirSync(dir, { recursive: true });
  const db = drizzle({ client: new PGlite(dir), schema });
  return { db: db as unknown as Db, migrate: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }) };
}

async function openPostgres(url: string): Promise<Handle> {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  // prepare: false keeps it working behind transaction poolers (Supabase :6543,
  // the recommended URL for serverless), which do not support prepared statements.
  const db = drizzle({ client: postgres(url, { max: 10, prepare: false }), schema });
  return { db: db as unknown as Db, migrate: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }) };
}

function migrationCount(): number {
  const journal = JSON.parse(readFileSync(path.join(MIGRATIONS_FOLDER, "meta", "_journal.json"), "utf8"));
  return Array.isArray(journal.entries) ? journal.entries.length : 0;
}

/** Apply pending migrations, then seed demo data into an empty database. */
async function prepare(handle: Handle): Promise<void> {
  await handle.migrate();
  if (process.env.SEED_DEMO_DATA !== "false") {
    const { seedIfEmpty } = await import("./seed");
    await seedIfEmpty(handle.db);
  }
}

async function boot(): Promise<Handle> {
  const url = process.env.DATABASE_URL;
  const handle = await (url ? openPostgres(url) : openPglite());
  await prepare(handle);
  return handle;
}

type DbState = { handle?: Promise<Handle>; migrations?: number };
const globalForDb = globalThis as unknown as { __oceanPulseDbState?: DbState };

/**
 * Lazily opens, migrates and (when empty) seeds the database once per process.
 * State lives on globalThis so dev HMR does not open a second PGlite instance on
 * the same data directory. In development, new migration files are applied
 * without restarting the dev server.
 */
export async function getDb(): Promise<Db> {
  // Database work (and the `new Date()` comparisons around it) is request-time
  // IO: io() suspends during prerendering and resolves immediately at request time.
  await io();
  if (process.env.NEXT_PHASE === "phase-production-build") {
    // A DB read during `next build` means a component escaped its <Suspense>
    // boundary / connection() call. Fail loudly instead of touching .data.
    throw new Error("getDb() called during next build: move the read behind connection() or cookies().");
  }
  const state = (globalForDb.__oceanPulseDbState ??= {});
  if (!state.handle) {
    state.migrations = migrationCount();
    state.handle = boot().catch((error) => {
      state.handle = undefined;
      throw error;
    });
  }
  const handle = await state.handle;
  if (process.env.NODE_ENV !== "production") {
    const count = migrationCount();
    if (count !== state.migrations) {
      await prepare(handle);
      state.migrations = count; // only after success, so a failed seed is retried
    }
  }
  return handle.db;
}
