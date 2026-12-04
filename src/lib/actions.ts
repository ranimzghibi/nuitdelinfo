import "server-only";
import type { z } from "zod";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import type { Db } from "@/lib/db/types";
import { UnauthenticatedError } from "@/lib/errors";
import { parseInput, toActionFailure, type ActionResult } from "@/lib/errors/action";

type PublicCtx = { db: Db };
type AuthedCtx = PublicCtx & { user: CurrentUser };

/**
 * Server Action factory: validate → (authenticate) → run the service → map errors.
 * Accepts FormData (forms) or a plain object (event handlers).
 */
export function publicAction<S extends z.ZodType, R>(
  scope: string,
  schema: S,
  handler: (input: z.infer<S>, ctx: PublicCtx) => Promise<R>,
) {
  return async (input: unknown): Promise<ActionResult<R>> => {
    try {
      const data = parseInput(schema, input);
      return { ok: true, data: await handler(data, { db: await getDb() }) };
    } catch (error) {
      return toActionFailure(error, scope);
    }
  };
}

export function authedAction<S extends z.ZodType, R>(
  scope: string,
  schema: S,
  handler: (input: z.infer<S>, ctx: AuthedCtx) => Promise<R>,
) {
  return async (input: unknown): Promise<ActionResult<R>> => {
    try {
      // Re-verify the session inside every action: never trust the client.
      const user = await getCurrentUser();
      if (!user) throw new UnauthenticatedError();
      const data = parseInput(schema, input);
      return { ok: true, data: await handler(data, { db: await getDb(), user }) };
    } catch (error) {
      return toActionFailure(error, scope);
    }
  };
}
