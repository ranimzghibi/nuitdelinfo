"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authedAction } from "@/lib/actions";
import { createGroupSchema, groupIdSchema, inviteCodeSchema, setRoleSchema, transferSchema } from "../schema";
import {
  createGroup,
  joinByInvite,
  joinPublicGroup,
  leaveGroup,
  regenerateInviteCode,
  setMemberRole,
  transferOwnership,
} from "./service";

export const createGroupAction = authedAction("create-group", createGroupSchema, async (input, { db, user }) => {
  const group = await createGroup(db, user.id, input);
  revalidatePath("/groups");
  redirect(`/groups/${group.slug}?created=1`);
});

export const joinGroupAction = authedAction("join-group", groupIdSchema, async ({ groupId }, { db, user }) => {
  const group = await joinPublicGroup(db, user.id, groupId);
  revalidatePath(`/groups/${group.slug}`);
});

export const joinByInviteAction = authedAction("join-invite", inviteCodeSchema, async ({ code }, { db, user }) => {
  const group = await joinByInvite(db, user.id, code);
  revalidatePath(`/groups/${group.slug}`);
  redirect(`/groups/${group.slug}?joined=1`);
});

export const leaveGroupAction = authedAction("leave-group", groupIdSchema, async ({ groupId }, { db, user }) => {
  await leaveGroup(db, user.id, groupId);
  revalidatePath("/groups", "layout");
});

export const setRoleAction = authedAction("set-role", setRoleSchema, async (input, { db, user }) => {
  await setMemberRole(db, user.id, input);
  revalidatePath("/groups", "layout");
});

export const transferOwnershipAction = authedAction("transfer-owner", transferSchema, async (input, { db, user }) => {
  await transferOwnership(db, user.id, input);
  revalidatePath("/groups", "layout");
});

export const regenerateInviteAction = authedAction("regen-invite", groupIdSchema, async ({ groupId }, { db, user }) => {
  await regenerateInviteCode(db, user.id, groupId);
  revalidatePath("/groups", "layout");
});
