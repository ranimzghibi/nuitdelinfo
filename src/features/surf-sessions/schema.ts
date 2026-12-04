import { z } from "zod";
import { ACTIVITIES, CLARITY, PRODUCTS, WAVE_SIZES, WINDS } from "./domain";

const count = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? undefined : v),
  z.coerce.number().int().min(0).max(5000).optional(),
);

export const sessionSchema = z
  .object({
    spotId: z.uuid("Choose a spot."),
    startedAt: z.coerce.date({ error: "Enter the start time." }),
    endedAt: z.coerce.date({ error: "Enter the end time." }),
    waveSize: z.enum(WAVE_SIZES).optional(),
    wind: z.enum(WINDS).optional(),
    waterClarity: z.enum(CLARITY).optional(),
    conditionsNote: z.string().trim().max(500).default(""),
    peopleEstimate: count,
    activities: z.array(z.enum(ACTIVITIES)).default([]),
    swimmers: count,
    practitioners: count,
    boatsFishing: count,
    boatsLeisure: count,
    boatsSailing: count,
    productsUsed: z.array(z.enum(PRODUCTS)).default([]),
  })
  .refine((s) => s.endedAt > s.startedAt, { path: ["endedAt"], message: "The session must end after it starts." })
  .refine((s) => s.endedAt.getTime() - s.startedAt.getTime() <= 12 * 3_600_000, {
    path: ["endedAt"],
    message: "A session lasts 12 hours at most.",
  });

export type SessionInput = z.infer<typeof sessionSchema>;
export const sessionIdSchema = z.object({ sessionId: z.uuid() });
