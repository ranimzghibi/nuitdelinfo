"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { env } from "@/config/env";
import { authedAction, publicAction } from "@/lib/actions";
import { clearSessionCookie, readSessionToken, setSessionCookie } from "@/lib/auth/session-cookie";
import { getDb } from "@/lib/db/client";
import { RateLimitError, ValidationError } from "@/lib/errors";
import { RateLimiter } from "@/lib/rate-limit";
import { profileSchema, safeNextPath, signInSchema, signUpSchema } from "../schema";
import {
  authenticate,
  createSession,
  deleteAccount,
  deleteSession,
  findUserBySessionToken,
  registerUser,
  updateProfile,
} from "./service";

// 10 attempts per 15 minutes per email+IP (sign-in) and per IP (sign-up).
const signInLimiter = new RateLimiter(10, 15 * 60_000);
const signUpLimiter = new RateLimiter(10, 15 * 60_000);

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export const signUpAction = publicAction("sign-up", signUpSchema, async (input, { db }) => {
  if (!signUpLimiter.consume(await clientIp())) throw new RateLimitError();
  const { id } = await registerUser(db, input);
  const session = await createSession(db, id, env().SESSION_TTL_DAYS);
  await setSessionCookie(session.token, session.expiresAt);
  redirect("/me?welcome=1");
});

export const signInAction = publicAction("sign-in", signInSchema, async (input, { db }) => {
  const key = `${input.email}|${await clientIp()}`;
  if (!signInLimiter.consume(key)) throw new RateLimitError();
  const userId = await authenticate(db, input.email, input.password);
  if (!userId) throw new ValidationError("Invalid email or password.");
  signInLimiter.reset(key);
  const session = await createSession(db, userId, env().SESSION_TTL_DAYS);
  await setSessionCookie(session.token, session.expiresAt);
  redirect(safeNextPath(input.next));
});

export async function signOutAction(): Promise<void> {
  const token = await readSessionToken();
  if (token) await deleteSession(await getDb(), token);
  await clearSessionCookie();
  redirect("/");
}

export const updateProfileAction = authedAction("update-profile", profileSchema, async (input, { db, user }) => {
  await updateProfile(db, user.id, input);
  revalidatePath("/", "layout");
});

export async function deleteAccountAction(): Promise<void> {
  const token = await readSessionToken();
  const db = await getDb();
  const user = token ? await findUserBySessionToken(db, token) : null;
  if (user) await deleteAccount(db, user.id);
  await clearSessionCookie();
  redirect("/?account=deleted");
}
