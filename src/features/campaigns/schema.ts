import { z } from "zod";
import { CAMPAIGN_TYPES, GOAL_UNITS, UPDATE_KINDS, WASTE_CATEGORIES } from "./domain/types";

/** Covers: a preset artwork or an image uploaded through /api/uploads. */
export const coverSchema = z
  .string()
  .regex(/^(preset:(waves|sunrise|reef|dunes|night)|\/api\/uploads\/[a-f0-9]{32}\.(jpg|png|webp))$/, "Choose a cover.");

const imagePath = z.string().regex(/^\/api\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/);

export const createCampaignSchema = z.object({
  groupId: z.uuid("Choose the organizing group."),
  type: z.enum(CAMPAIGN_TYPES),
  title: z.string().trim().min(4, "Use at least 4 characters.").max(80),
  description: z.string().trim().min(20, "Describe the campaign in at least 20 characters.").max(2000),
  objective: z.string().trim().min(10, "State the environmental objective.").max(300),
  spotId: z.uuid("Choose a beach."),
  startsAt: z.coerce.date({ error: "Choose a date and time." }),
  durationMinutes: z.coerce.number().int().min(15).max(1440),
  maxParticipants: z.coerce.number().int().min(1, "At least 1 participant.").max(500),
  goalTarget: z.coerce.number().int().positive("The goal must be a positive number.").max(100_000),
  goalUnit: z.enum(GOAL_UNITS),
  coverImage: coverSchema,
  safetyAck: z.coerce.boolean().optional(),
});

export const campaignIdSchema = z.object({ campaignId: z.uuid() });

export const attendanceSchema = z.object({
  campaignId: z.uuid(),
  userId: z.uuid(),
  attended: z.coerce.boolean(),
});

export const postUpdateSchema = z.object({
  campaignId: z.uuid(),
  kind: z.enum(UPDATE_KINDS),
  body: z.string().trim().min(3, "Write a few words.").max(1500),
  image: imagePath.optional(),
});

const optionalCount = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? undefined : v),
  z.coerce.number().int().min(0).max(100_000).optional(),
);

export const declareImpactSchema = z.object({
  campaignId: z.uuid(),
  participantsPresent: z.coerce.number().int().min(0).max(1000),
  bagsCollected: optionalCount,
  estimatedKg: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().min(0).max(100_000).optional(),
  ),
  peopleReached: optionalCount,
  wasteCategories: z.array(z.enum(WASTE_CATEGORIES)).max(WASTE_CATEGORIES.length).default([]),
  beforeImage: imagePath.optional(),
  afterImage: imagePath.optional(),
  comment: z.string().trim().max(1500).default(""),
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type DeclareImpactInput = z.infer<typeof declareImpactSchema>;
