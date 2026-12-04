import { z } from "zod";

export const GROUP_ROLES = ["owner", "organizer", "member"] as const;
export type GroupRole = (typeof GROUP_ROLES)[number];

export const createGroupSchema = z.object({
  name: z.string().trim().min(3, "Use at least 3 characters.").max(60),
  description: z.string().trim().max(500).default(""),
  visibility: z.enum(["public", "private"]).default("public"),
  homeSpotId: z.uuid().optional(),
});

export const groupIdSchema = z.object({ groupId: z.uuid() });
export const inviteCodeSchema = z.object({ code: z.string().trim().min(6).max(16) });
export const setRoleSchema = z.object({
  groupId: z.uuid(),
  userId: z.uuid(),
  role: z.enum(["organizer", "member"]),
});
export const transferSchema = z.object({ groupId: z.uuid(), userId: z.uuid() });

export type CreateGroupInput = z.infer<typeof createGroupSchema>;

/** Roles allowed to run campaigns, post updates, record impact and launch challenges. */
export const MANAGER_ROLES: GroupRole[] = ["owner", "organizer"];
