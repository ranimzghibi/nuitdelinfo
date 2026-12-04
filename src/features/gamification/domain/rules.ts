import type { PointMeta } from "@/lib/db/schema/gamification";

export type PointSource =
  | "session_logged"
  | "report_submitted"
  | "report_confirmation"
  | "campaign_attendance"
  | "campaign_organized"
  | "challenge_joined"
  | "mission_completed";

type Rule = {
  points: number;
  /** Validated immediately (low-value, capped) vs. pending until someone else verifies. */
  autoValidate: boolean;
  /** Max events of this source per user per UTC day; extra events earn nothing. */
  dailyCap: number | null;
  label: string;
};

/**
 * Engagement rules. Quality over volume: the big rewards need a *second person*
 * (organizer attendance, community confirmation, impact verification), and
 * self-declared quantities such as kilos never earn points.
 */
export const POINT_RULES: Record<PointSource, Rule> = {
  session_logged: { points: 5, autoValidate: true, dailyCap: 3, label: "Surf session logged" },
  report_submitted: { points: 10, autoValidate: false, dailyCap: 5, label: "Observation confirmed" },
  report_confirmation: { points: 2, autoValidate: true, dailyCap: 10, label: "Confirmed someone's observation" },
  campaign_attendance: { points: 20, autoValidate: false, dailyCap: null, label: "Campaign attendance verified" },
  campaign_organized: { points: 30, autoValidate: true, dailyCap: null, label: "Organized a verified campaign" },
  challenge_joined: { points: 10, autoValidate: true, dailyCap: null, label: "Group accepted a challenge" },
  mission_completed: { points: 0, autoValidate: true, dailyCap: 5, label: "Ocean Quest mission completed" },
};

export const PHOTO_BONUS = 5;

/** Points for an event; missions pass their own value (bounded). */
export function pointsFor(source: PointSource, meta: PointMeta = {}, missionPoints = 0): number {
  if (source === "mission_completed") return Math.max(0, Math.min(50, missionPoints));
  const base = POINT_RULES[source].points;
  return source === "report_submitted" && meta.hasPhoto ? base + PHOTO_BONUS : base;
}

export const LEVELS = [
  { min: 0, name: "Ripple" },
  { min: 50, name: "Swell" },
  { min: 150, name: "Wave" },
  { min: 300, name: "Breaker" },
  { min: 600, name: "Tide" },
  { min: 1000, name: "Current" },
  { min: 1600, name: "Deep Ocean" },
] as const;

export type LevelInfo = { level: number; name: string; points: number; nextAt: number | null; progress: number };

export function levelFor(points: number): LevelInfo {
  const safe = Math.max(0, points);
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) if (safe >= LEVELS[i].min) index = i;
  const current = LEVELS[index];
  const next = LEVELS[index + 1];
  const progress = next ? (safe - current.min) / (next.min - current.min) : 1;
  return { level: index + 1, name: current.name, points: safe, nextAt: next?.min ?? null, progress };
}
