"use server";

import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requireGroupRole } from "@/features/groups/server/service";
import { authedAction } from "@/lib/actions";
import { groupMembers } from "@/lib/db/schema";
import { runAi } from "@/services/ai";
import { challengeGeneratorTask, FOCUSES } from "@/services/ai/modules/challenge-generator";

/** Ocean Challenge Generator, sized with the group's real member count. */
export const suggestChallengesAction = authedAction(
  "challenge-generator",
  z.object({ hostGroupId: z.uuid(), days: z.coerce.number().int().min(1).max(92), focus: z.enum(FOCUSES) }),
  async ({ hostGroupId, days, focus }, { db, user }) => {
    await requireGroupRole(db, hostGroupId, user.id);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(groupMembers).where(eq(groupMembers.groupId, hostGroupId));
    return runAi(challengeGeneratorTask({ groupSize: n, days, focus }, user.id));
  },
);
