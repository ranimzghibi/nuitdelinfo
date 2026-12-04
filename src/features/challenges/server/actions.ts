"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authedAction } from "@/lib/actions";
import { createChallengeSchema, joinOpenSchema, respondSchema } from "../schema";
import { createChallenge, joinOpenChallenge, respondToChallenge } from "./service";

export const createChallengeAction = authedAction("create-challenge", createChallengeSchema, async (input, { db, user }) => {
  const { id } = await createChallenge(db, user.id, input);
  revalidatePath("/challenges");
  redirect(`/challenges/${id}?created=1`);
});

export const respondChallengeAction = authedAction("respond-challenge", respondSchema, async (input, { db, user }) => {
  await respondToChallenge(db, user.id, input);
  revalidatePath(`/challenges/${input.challengeId}`);
  revalidatePath("/challenges");
});

export const joinOpenChallengeAction = authedAction("join-challenge", joinOpenSchema, async (input, { db, user }) => {
  await joinOpenChallenge(db, user.id, input);
  revalidatePath(`/challenges/${input.challengeId}`);
  revalidatePath("/challenges");
});
