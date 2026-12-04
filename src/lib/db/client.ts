import "server-only";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { io } from "next/cache";
import { applyMigrations, MIGRATION_COUNT } from "./migrations";
import * as schema from "./schema";
import type { Db } from "./types";

let resolvedDataDir: string | undefined;

/**
 * DATA_DIR (default `.data`), created if missing. On a read-only filesystem
 * (serverless hosts such as Vercel, where only the temp directory is writable)
 * it falls back to the temp directory: per-instance data, lost when the instance
 * stops. Fine for the demo; persistent deployments set DATABASE_URL.
 */
export function dataDir(): string {
  if (resolvedDataDir) return resolvedDataDir;
  const configured = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR ?? ".data");
  try {
    mkdirSync(configured, { recursive: true });
    resolvedDataDir = configured;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? "";
    if (!["EROFS", "EACCES", "EPERM"].includes(code)) throw error;
    resolvedDataDir = path.join(tmpdir(), "ocean-pulse");
    console.warn(`[db] ${configured} is not writable (${code}): using temporary ${resolvedDataDir}; data is lost when this instance stops.`);
  }
  return resolvedDataDir;
}

async function openPglite(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const dir = path.join(dataDir(), "pglite");
  mkdirSync(dir, { recursive: true });
  return drizzle({ client: new PGlite(dir), schema }) as unknown as Db;
}

async function openPostgres(url: string): Promise<Db> {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  // prepare: false keeps it working behind transaction poolers (Supabase :6543,
  // the recommended URL for serverless), which do not support prepared statements.
  return drizzle({ client: postgres(url, { max: 10, prepare: false }), schema }) as unknown as Db;
}

/** Apply pending migrations, then seed demo data into an empty database. */
async function prepare(db: Db): Promise<void> {
  await applyMigrations(db);
  if (process.env.SEED_DEMO_DATA !== "false") {
    const { seedIfEmpty } = await import("./seed");
    await seedIfEmpty(db);
  }
}

async function boot(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  const db = await (url ? openPostgres(url) : openPglite());
  await prepare(db);
  return db;
}

type DbState = { handle?: Promise<Db>; migrations?: number };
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
    state.migrations = MIGRATION_COUNT;
    state.handle = boot().catch((error) => {
      state.handle = undefined;
      throw error;
    });
  }
  const db = await state.handle;
  // In development, HMR re-evaluates this module when drizzle/ changes.
  if (process.env.NODE_ENV !== "production" && MIGRATION_COUNT !== state.migrations) {
    await prepare(db);
    state.migrations = MIGRATION_COUNT; // only after success, so a failed seed is retried
  }
  return db;
}
