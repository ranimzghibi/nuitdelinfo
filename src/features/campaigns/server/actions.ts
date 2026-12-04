"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authedAction } from "@/lib/actions";
import {
  attendanceSchema,
  campaignIdSchema,
  createCampaignSchema,
  declareImpactSchema,
  postUpdateSchema,
} from "../schema";
import { declareImpact, verifyImpact } from "./impact";
import { markAttendance, postUpdate, removeParticipant } from "./organizer";
import { createCampaign, joinCampaign, leaveCampaign } from "./service";

const refresh = (campaignId: string) => {
  revalidatePath(`/campaigns/${campaignId}`, "layout");
  revalidatePath("/campaigns");
};

export const createCampaignAction = authedAction("create-campaign", createCampaignSchema, async (input, { db, user }) => {
  const { id } = await createCampaign(db, user.id, input);
  revalidatePath("/campaigns");
  redirect(`/campaigns/${id}?published=1`);
});

export const joinCampaignAction = authedAction("join-campaign", campaignIdSchema, async ({ campaignId }, { db, user }) => {
  await joinCampaign(db, user.id, campaignId);
  refresh(campaignId);
});

export const leaveCampaignAction = authedAction("leave-campaign", campaignIdSchema, async ({ campaignId }, { db, user }) => {
  await leaveCampaign(db, user.id, campaignId);
  refresh(campaignId);
});

export const markAttendanceAction = authedAction("attendance", attendanceSchema, async (input, { db, user }) => {
  await markAttendance(db, user.id, input);
  refresh(input.campaignId);
});

export const removeParticipantAction = authedAction(
  "remove-participant",
  z.object({ campaignId: z.uuid(), userId: z.uuid() }),
  async (input, { db, user }) => {
    await removeParticipant(db, user.id, input);
    refresh(input.campaignId);
  },
);

export const postUpdateAction = authedAction("post-update", postUpdateSchema, async (input, { db, user }) => {
  await postUpdate(db, user.id, input);
  refresh(input.campaignId);
});

export const declareImpactAction = authedAction("declare-impact", declareImpactSchema, async (input, { db, user }) => {
  await declareImpact(db, user.id, input);
  refresh(input.campaignId);
});

export const verifyImpactAction = authedAction("verify-impact", campaignIdSchema, async ({ campaignId }, { db, user }) => {
  await verifyImpact(db, user.id, campaignId);
  refresh(campaignId);
  revalidatePath("/explore");
});
