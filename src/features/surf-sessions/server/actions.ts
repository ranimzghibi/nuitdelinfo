"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authedAction } from "@/lib/actions";
import { sessionIdSchema, sessionSchema } from "../schema";
import { deleteSession, logSession, updateSession } from "./service";

export const logSessionAction = authedAction("log-session", sessionSchema, async (input, { db, user }) => {
  await logSession(db, user.id, input);
  revalidatePath("/surf");
  redirect("/surf?logged=1");
});

export const updateSessionAction = authedAction(
  "update-session",
  z.object({ sessionId: z.uuid(), session: sessionSchema }),
  async ({ sessionId, session }, { db, user }) => {
    await updateSession(db, user.id, sessionId, session);
    revalidatePath("/surf");
    redirect("/surf?updated=1");
  },
);

export const deleteSessionAction = authedAction("delete-session", sessionIdSchema, async ({ sessionId }, { db, user }) => {
  await deleteSession(db, user.id, sessionId);
  revalidatePath("/surf");
  redirect("/surf");
});
