import { and, eq, gt, sql } from "drizzle-orm";
import { getDummyHash, hashPassword, verifyPassword } from "@/lib/auth/password";
import { generateSessionToken, hashSessionToken } from "@/lib/auth/tokens";
import { authSessions, profiles, users } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ConflictError } from "@/lib/errors";
import type { ProfileInput, SignUpInput } from "../schema";

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  avatar: ProfileInput["avatar"];
  gearLevel: ProfileInput["gearLevel"];
  homeSpotId: string | null;
};

const DAY_MS = 86_400_000;

export async function registerUser(db: DbOrTx, input: SignUpInput): Promise<{ id: string }> {
  const passwordHash = await hashPassword(input.password);
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(sql`lower(${users.email})`, input.email.toLowerCase()));
    if (existing) throw new ConflictError("An account with this email already exists.");
    const [user] = await tx
      .insert(users)
      .values({ email: input.email.toLowerCase(), passwordHash })
      .returning({ id: users.id });
    await tx.insert(profiles).values({ id: user.id, displayName: input.displayName });
    return user;
  });
}

/** Returns the user id when the credentials match; null otherwise (constant-ish time). */
export async function authenticate(db: DbOrTx, email: string, password: string): Promise<string | null> {
  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(sql`lower(${users.email})`, email.toLowerCase()));
  const ok = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
  return user && ok ? user.id : null;
}

export async function createSession(db: DbOrTx, userId: string, ttlDays: number) {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + ttlDays * DAY_MS);
  await db.insert(authSessions).values({ userId, tokenHash: hashSessionToken(token), expiresAt });
  return { token, expiresAt };
}

export async function deleteSession(db: DbOrTx, token: string): Promise<void> {
  await db.delete(authSessions).where(eq(authSessions.tokenHash, hashSessionToken(token)));
}

export async function findUserBySessionToken(db: DbOrTx, token: string): Promise<CurrentUser | null> {
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: profiles.displayName,
      avatar: profiles.avatar,
      gearLevel: profiles.gearLevel,
      homeSpotId: profiles.homeSpotId,
    })
    .from(authSessions)
    .innerJoin(users, eq(users.id, authSessions.userId))
    .innerJoin(profiles, eq(profiles.id, users.id))
    .where(and(eq(authSessions.tokenHash, hashSessionToken(token)), gt(authSessions.expiresAt, new Date())));
  return row ?? null;
}

export async function updateProfile(db: DbOrTx, userId: string, input: ProfileInput): Promise<void> {
  await db
    .update(profiles)
    .set({
      displayName: input.displayName,
      avatar: input.avatar,
      gearLevel: input.gearLevel,
      homeSpotId: input.homeSpotId ?? null,
    })
    .where(eq(profiles.id, userId));
}

/** Right to erasure: removes credentials, profile and sessions (cascade). */
export async function deleteAccount(db: DbOrTx, userId: string): Promise<void> {
  await db.delete(users).where(eq(users.id, userId));
}
