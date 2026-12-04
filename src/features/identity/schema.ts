import { z } from "zod";

export const AVATARS = ["turtle", "fish", "shell", "shrimp", "anchor", "sailboat", "waves", "sun"] as const;
export const GEAR_LEVELS = ["beginner", "intermediate", "expert"] as const;

export type Avatar = (typeof AVATARS)[number];
export type GearLevel = (typeof GEAR_LEVELS)[number];

const email = z.email("Enter a valid email address.").max(254).trim().toLowerCase();

export const signUpSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least 2 characters.").max(40),
  email,
  password: z.string().min(8, "Use at least 8 characters.").max(128),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(128),
  next: z.string().optional(),
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least 2 characters.").max(40),
  avatar: z.enum(AVATARS),
  homeSpotId: z.uuid().optional(),
  gearLevel: z.enum(GEAR_LEVELS),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;

/** Only same-origin relative paths are accepted as post-login destinations (no open redirect). */
export function safeNextPath(next: string | undefined | null, fallback = "/explore"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
