import { z } from "zod";
import { CHALLENGE_TEMPLATES, TEMPLATE_META, type ChallengeTemplate } from "@/features/challenges/domain/templates";
import type { AiTask } from "../run";

export const FOCUSES = ["cleanup", "awareness", "exploration", "impact"] as const;
export type Focus = (typeof FOCUSES)[number];
export type GeneratorInput = { groupSize: number; days: number; focus: Focus };

const suggestion = z.object({
  template: z.enum(CHALLENGE_TEMPLATES),
  title: z.string(),
  description: z.string(),
  goalTarget: z.number().int(),
  days: z.number().int(),
});
const output = z.object({ suggestions: z.array(suggestion) });
export type GeneratorOutput = z.infer<typeof output>;

const PRIMARY: Record<Focus, ChallengeTemplate> = {
  cleanup: "beach_guardians",
  awareness: "plastic_awareness",
  exploration: "ocean_explorer",
  impact: "community_impact",
};

/** Goals scale with group size and duration so a challenge is reachable but not trivial. */
export function scaledGoal(template: ChallengeTemplate, groupSize: number, days: number): number {
  const weeks = Math.max(1, Math.round(days / 7));
  switch (template) {
    case "beach_guardians":
      return Math.max(3, Math.round(groupSize * 0.6 * Math.ceil(weeks / 2)));
    case "plastic_awareness":
      return Math.max(1, Math.round(weeks / 2));
    case "ocean_explorer":
      return Math.max(3, Math.round(groupSize / 2 + weeks));
    case "community_impact":
      return 80;
  }
}

function rules(i: GeneratorInput): GeneratorOutput {
  const order = [PRIMARY[i.focus], ...CHALLENGE_TEMPLATES.filter((t) => t !== PRIMARY[i.focus])].slice(0, 3);
  return {
    suggestions: order.map((template) => ({
      template,
      title: TEMPLATE_META[template].name,
      description: `${TEMPLATE_META[template].question} ${TEMPLATE_META[template].rule}`,
      goalTarget: scaledGoal(template, i.groupSize, i.days),
      days: i.days,
    })),
  };
}

/** Ocean Challenge Generator: challenges sized to the group, duration and objective. */
export function challengeGeneratorTask(input: GeneratorInput, actor?: string): AiTask<GeneratorInput, GeneratorOutput> {
  return {
    module: "challenge-generator",
    input,
    actor,
    system:
      "You design friendly, cooperative environmental challenges between volunteer groups. Scores are only computed from verified actions. Write in English. Never promise rewards with monetary value.",
    prompt: (i) =>
      `Group size: ${i.groupSize} members. Duration: ${i.days} days. Objective focus: ${i.focus}.\nTemplates (use only these ids): ${CHALLENGE_TEMPLATES.map((t) => `${t} = ${TEMPLATE_META[t].question} (unit: ${TEMPLATE_META[t].unit})`).join("; ")}.\nPropose exactly 3 suggestions, most relevant first, each with a motivating title (<60 chars), a one-sentence description, a realistic goalTarget in the template's unit for this group size and duration, and days = ${i.days}.`,
    schema: output,
    guard: (o, i) => {
      if (o.suggestions.length === 0 || o.suggestions.length > 3) return "wrong number of suggestions";
      for (const s of o.suggestions) {
        if (s.days !== i.days) return "duration changed";
        const cap = s.template === "community_impact" ? 100 : Math.max(10, i.groupSize * i.days);
        if (s.goalTarget < 1 || s.goalTarget > cap) return "unrealistic goal";
      }
      return null;
    },
    fallback: rules,
    maxTokens: 6000,
  };
}
