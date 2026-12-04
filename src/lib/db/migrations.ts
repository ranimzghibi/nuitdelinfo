import { createHash } from "node:crypto";
import type { MigrationConfig, MigrationMeta } from "drizzle-orm/migrator";
import journal from "../../../drizzle/meta/_journal.json";
import type { Db } from "./types";

/**
 * The drizzle/ migrations, bundled at build time (`?raw` is a text rule in
 * next.config.ts and built into Vitest) instead of read from disk: serverless
 * hosts such as Vercel do not guarantee that `process.cwd()` holds the project.
 */
const sources = import.meta.glob<string>("/drizzle/*.sql", { query: "?raw", import: "default", eager: true });

export const MIGRATION_COUNT = journal.entries.length;

/** What drizzle's readMigrationFiles() returns for drizzle/, hashes included. */
export function bundledMigrations(): MigrationMeta[] {
  return journal.entries.map((entry) => {
    const query = sources[`/drizzle/${entry.tag}.sql`];
    if (query === undefined) throw new Error(`Migration ${entry.tag}.sql is missing from the bundle`);
    return {
      sql: query.split("--> statement-breakpoint"),
      bps: entry.breakpoints,
      folderMillis: entry.when,
      hash: createHash("sha256").update(query).digest("hex"),
    };
  });
}

/** drizzle's migrate() (pglite and postgres-js alike), fed from the bundle. */
export async function applyMigrations(db: Db): Promise<void> {
  const { dialect, session } = db as unknown as {
    dialect: { migrate(migrations: MigrationMeta[], session: unknown, config: MigrationConfig): Promise<void> };
    session: unknown;
  };
  await dialect.migrate(bundledMigrations(), session, { migrationsFolder: "drizzle" });
}
