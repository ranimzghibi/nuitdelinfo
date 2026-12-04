import { z } from "zod";
import { CHALLENGE_TEMPLATES } from "./domain/templates";

export const createChallengeSchema = z
  .object({
    hostGroupId: z.uuid("Choose your group."),
    template: z.enum(CHALLENGE_TEMPLATES),
    title: z.string().trim().min(4, "Use at least 4 characters.").max(80),
    description: z.string().trim().max(600).default(""),
    opponentGroupId: z.uuid().optional(),
    openToCommunity: z.coerce.boolean().default(false),
    startsAt: z.coerce.date({ error: "Choose a start date." }),
    endsAt: z.coerce.date({ error: "Choose an end date." }),
    goalTarget: z.coerce.number().int().positive("Set a positive goal.").max(10_000),
  })
  .refine((c) => c.endsAt > c.startsAt, { path: ["endsAt"], message: "The challenge must end after it starts." })
  .refine((c) => c.endsAt.getTime() - c.startsAt.getTime() <= 92 * 86_400_000, { path: ["endsAt"], message: "Three months at most." })
  .refine((c) => c.openToCommunity || c.opponentGroupId, { path: ["opponentGroupId"], message: "Invite a group or open it to the community." })
  .refine((c) => c.opponentGroupId !== c.hostGroupId, { path: ["opponentGroupId"], message: "Challenge another group." });

export const respondSchema = z.object({ challengeId: z.uuid(), groupId: z.uuid(), accept: z.coerce.boolean() });
export const joinOpenSchema = z.object({ challengeId: z.uuid(), groupId: z.uuid() });

export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
