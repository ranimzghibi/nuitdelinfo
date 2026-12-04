import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { findUserBySessionToken, type CurrentUser } from "@/features/identity/server/service";
import { getDb } from "@/lib/db/client";
import { readSessionToken } from "./session-cookie";

/**
 * Data Access Layer entry point: the signed-in user for this request, or null.
 * Reads cookies(), so callers must render behind <Suspense>.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = await readSessionToken();
  if (!token) return null;
  return findUserBySessionToken(await getDb(), token);
});

/** For pages that need a user: redirects to sign-in and comes back afterwards. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return user;
}

export type { CurrentUser };
