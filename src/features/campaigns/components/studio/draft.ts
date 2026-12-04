import { CAMPAIGN_TYPE_META, type CampaignType, type GoalUnit } from "../../domain/types";

export type Draft = {
  groupId: string;
  type: CampaignType;
  title: string;
  description: string;
  objective: string;
  spotId: string;
  date: string; // datetime-local value, interpreted in the browser's timezone
  durationMinutes: number;
  maxParticipants: number;
  goalTarget: number;
  goalUnit: GoalUnit;
  coverImage: string;
  safety: boolean[];
};

export const SAFETY_ITEMS = [
  "The action is organised in advance, with a meeting point and an organizer on site.",
  "Participants are briefed and supervised; minors take part only with a responsible adult.",
  "Local rules and any required authorisations for this beach are respected.",
  "Nobody touches hazardous or unknown waste (syringes, chemicals, munitions…). It is reported to the competent authorities.",
];

export function emptyDraft(groupId: string): Draft {
  return {
    groupId,
    type: "beach_cleanup",
    title: "",
    description: "",
    objective: "",
    spotId: "",
    date: "",
    durationMinutes: 120,
    maxParticipants: 20,
    goalTarget: 20,
    goalUnit: "participants",
    coverImage: "preset:waves",
    safety: SAFETY_ITEMS.map(() => false),
  };
}

export type StepId = "type" | "mission" | "place" | "goal" | "cover" | "safety" | "preview";
export type DraftErrors = Partial<Record<keyof Draft, string>>;

export function stepsFor(type: CampaignType): StepId[] {
  const steps: StepId[] = ["type", "mission", "place", "goal", "cover"];
  if (CAMPAIGN_TYPE_META[type].physical) steps.push("safety");
  steps.push("preview");
  return steps;
}

/** Client-side guidance only — the server validates everything again. */
export function validateStep(step: StepId, d: Draft, now = new Date()): DraftErrors {
  const e: DraftErrors = {};
  if (step === "type" && !d.groupId) e.groupId = "Choose the organizing group.";
  if (step === "mission") {
    if (d.title.trim().length < 4) e.title = "Use at least 4 characters.";
    if (d.description.trim().length < 20) e.description = "Describe the campaign in at least 20 characters.";
    if (d.objective.trim().length < 10) e.objective = "State the environmental objective.";
  }
  if (step === "place") {
    if (!d.spotId) e.spotId = "Choose a beach.";
    if (!d.date) e.date = "Choose a date and time.";
    else if (new Date(d.date).getTime() <= now.getTime()) e.date = "Choose a date in the future.";
  }
  if (step === "goal") {
    if (!(d.maxParticipants >= 1 && d.maxParticipants <= 500)) e.maxParticipants = "Between 1 and 500.";
    if (!(d.goalTarget > 0)) e.goalTarget = "The goal must be a positive number.";
    if (!(d.durationMinutes >= 15 && d.durationMinutes <= 1440)) e.durationMinutes = "Between 15 minutes and 24 hours.";
  }
  if (step === "safety" && d.safety.some((v) => !v)) e.safety = "Confirm every point of the safety framework.";
  return e;
}

/** Maps server field errors back to the step that owns the field. */
export function stepOfField(field: string): StepId {
  if (["title", "description", "objective"].includes(field)) return "mission";
  if (["spotId", "startsAt"].includes(field)) return "place";
  if (["maxParticipants", "goalTarget", "goalUnit", "durationMinutes"].includes(field)) return "goal";
  if (field === "coverImage") return "cover";
  if (field === "safetyAck") return "safety";
  return "type";
}
