import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { authSessions } from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import { ConflictError } from "@/lib/errors";
import { RateLimiter } from "@/lib/rate-limit";
import { createTestDb } from "@/test/db";
import { safeNextPath } from "../schema";
import {
  authenticate,
  createSession,
  deleteAccount,
  deleteSession,
  findUserBySessionToken,
  registerUser,
} from "./service";

describe("identity service", () => {
  let db: Db;
  beforeAll(async () => {
    db = await createTestDb();
  });

  it("registers a user with a profile and authenticates with the right password only", async () => {
    const { id } = await registerUser(db, { displayName: "Lina", email: "lina@ocean.test", password: "wave-rider-1" });
    expect(await authenticate(db, "LINA@ocean.test", "wave-rider-1")).toBe(id);
    expect(await authenticate(db, "lina@ocean.test", "wrong-password")).toBeNull();
    expect(await authenticate(db, "nobody@ocean.test", "wave-rider-1")).toBeNull();
  });

  it("rejects a duplicate email regardless of case", async () => {
    await expect(
      registerUser(db, { displayName: "Copy", email: "Lina@Ocean.test", password: "another-pass" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("resolves a session token to the user and stops after sign-out", async () => {
    const id = await authenticate(db, "lina@ocean.test", "wave-rider-1");
    const { token } = await createSession(db, id!, 30);
    const user = await findUserBySessionToken(db, token);
    expect(user).toMatchObject({ id, displayName: "Lina", gearLevel: "beginner", avatar: "turtle" });

    await deleteSession(db, token);
    expect(await findUserBySessionToken(db, token)).toBeNull();
  });

  it("never stores the raw token and ignores expired sessions", async () => {
    const id = await authenticate(db, "lina@ocean.test", "wave-rider-1");
    const { token } = await createSession(db, id!, 30);
    const rows = await db.select().from(authSessions).where(eq(authSessions.userId, id!));
    expect(rows.every((r) => r.tokenHash !== token)).toBe(true);

    await db.update(authSessions).set({ expiresAt: new Date(Date.now() - 1000) });
    expect(await findUserBySessionToken(db, token)).toBeNull();
  });

  it("deletes the account and everything that cascades from it", async () => {
    const { id } = await registerUser(db, { displayName: "Temp", email: "temp@ocean.test", password: "temporary-1" });
    await createSession(db, id, 1);
    await deleteAccount(db, id);
    expect(await authenticate(db, "temp@ocean.test", "temporary-1")).toBeNull();
    expect(await db.select().from(authSessions).where(eq(authSessions.userId, id))).toHaveLength(0);
  });
});

describe("safeNextPath (open-redirect guard)", () => {
  it.each([
    ["/campaigns/42", "/campaigns/42"],
    ["https://evil.example", "/explore"],
    ["//evil.example", "/explore"],
    ["/\\evil.example", "/explore"],
    [undefined, "/explore"],
  ])("%s → %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });
});

describe("RateLimiter", () => {
  it("blocks after the budget and recovers after the window", () => {
    let now = 0;
    const limiter = new RateLimiter(3, 1000, () => now);
    expect([1, 2, 3].map(() => limiter.consume("k"))).toEqual([true, true, true]);
    expect(limiter.consume("k")).toBe(false);
    expect(limiter.consume("other")).toBe(true);
    now = 1001;
    expect(limiter.consume("k")).toBe(true);
  });
});
