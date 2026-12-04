import { z } from "zod";
import { REPORT_CATEGORIES } from "./domain";

export const reportSchema = z.object({
  category: z.enum(REPORT_CATEGORIES, { error: "Choose a category." }),
  description: z.string().trim().min(10, "Describe what you saw (10 characters minimum).").max(1000),
  spotId: z.uuid().optional(),
  lat: z.coerce.number({ error: "Pick the location on the map." }).min(-90).max(90),
  lng: z.coerce.number({ error: "Pick the location on the map." }).min(-180).max(180),
  observedAt: z.coerce.date({ error: "When did you see it?" }),
  photo: z.string().regex(/^\/api\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/).optional(),
  hazardous: z.coerce.boolean().default(false),
});

export type ReportInput = z.infer<typeof reportSchema>;
export const reportIdSchema = z.object({ reportId: z.uuid() });
