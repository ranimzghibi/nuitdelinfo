"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { authedAction } from "@/lib/actions";
import { profiles } from "@/lib/db/schema";
import { LEVELS } from "../domain/layouts";

/** Remembers the reader's knowledge level (also used as the default on every product). */
export const setGearLevelAction = authedAction("gear-level", z.object({ level: z.enum(LEVELS) }), async ({ level }, { db, user }) => {
  await db.update(profiles).set({ gearLevel: level }).where(eq(profiles.id, user.id));
});
