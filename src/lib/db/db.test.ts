import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "@/test/db";
import { profiles, users } from "./schema";
import type { Db } from "./types";

describe("database (PGlite + migrations)", () => {
  let db: Db;
  beforeAll(async () => {
    db = await createTestDb();
  });

  it("inserts and reads a user with its profile", async () => {
    const [user] = await db
      .insert(users)
      .values({ email: "lina@example.org", passwordHash: "x" })
      .returning();
    await db.insert(profiles).values({ id: user.id, displayName: "Lina" });

    const [row] = await db.select().from(profiles).where(eq(profiles.id, user.id));
    expect(row.displayName).toBe("Lina");
    expect(row.gearLevel).toBe("beginner");
  });

  it("enforces case-insensitive email uniqueness", async () => {
    await expect(
      db.insert(users).values({ email: "LINA@example.org", passwordHash: "x" }),
    ).rejects.toThrow();
  });

  it("supports transactions that roll back", async () => {
    await expect(
      db.transaction(async (tx) => {
        await tx.insert(users).values({ email: "temp@example.org", passwordHash: "x" });
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.email, "temp@example.org"));
    expect(count).toBe(0);
  });
});
