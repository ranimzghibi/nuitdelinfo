import path from "node:path";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { describe, expect, it } from "vitest";
import { bundledMigrations, MIGRATION_COUNT } from "./migrations";

describe("bundled migrations", () => {
  it("match drizzle's reading of drizzle/, hashes included, so migrated databases stay migrated", () => {
    const fromDisk = readMigrationFiles({ migrationsFolder: path.join(process.cwd(), "drizzle") });
    expect(MIGRATION_COUNT).toBe(fromDisk.length);
    expect(bundledMigrations()).toEqual(fromDisk);
  });
});
