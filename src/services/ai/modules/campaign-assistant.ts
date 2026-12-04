import { z } from "zod";
import { CAMPAIGN_TYPE_META, CAMPAIGN_TYPES, GOAL_UNITS, type CampaignType } from "@/features/campaigns/domain/types";
import { isGrounded } from "../guard";
import type { AiTask } from "../run";

export type AssistantInput = { idea: string; type?: CampaignType; place?: string };

const output = z.object({
  type: z.enum(CAMPAIGN_TYPES),
  title: z.string(),
  description: z.string(),
  objective: z.string(),
  goalTarget: z.number().int(),
  goalUnit: z.enum(GOAL_UNITS),
  awarenessPost: z.string(),
});
export type AssistantOutput = z.infer<typeof output>;

const KEYWORDS: Array<[RegExp, CampaignType]> = [
  [/clean|nettoy|ramass|litter|d[ée]chet|trash/i, "beach_cleanup"],
  [/surf|session|paddle|board/i, "community_surf_day"],
  [/school|[ée]cole|atelier|workshop|teach|educat|kids|enfants/i, "educational"],
  [/zero|z[ée]ro|reduce|r[ée]dui|plastic-free|sans plastique|reusable|r[ée]utilis/i, "waste_reduction"],
  [/aware|sensibilis|stand|campaign|poster|affiche/i, "awareness"],
];

const DEFAULT_GOAL: Record<CampaignType, number> = { beach_cleanup: 10, community_surf_day: 20, educational: 100, waste_reduction: 30, awareness: 200 };

function rulesDraft(i: AssistantInput): AssistantOutput {
  const type = i.type ?? KEYWORDS.find(([re]) => re.test(i.idea))?.[1] ?? "beach_cleanup";
  const meta = CAMPAIGN_TYPE_META[type];
  const where = i.place ? ` at ${i.place}` : "";
  const idea = i.idea.trim().replace(/\s+/g, " ");
  return {
    type,
    title: `${meta.example}${i.place ? ` — ${i.place}` : ""}`.slice(0, 80),
    description: `${idea.charAt(0).toUpperCase()}${idea.slice(1)}${/[.!?]$/.test(idea) ? "" : "."} ${meta.tagline} Everyone is welcome; the organizers brief participants on arrival.`.slice(0, 2000),
    objective: `${meta.tagline.replace(/\.$/, "")}${where}, with results recorded and verified after the action.`.slice(0, 300),
    goalTarget: DEFAULT_GOAL[type],
    goalUnit: meta.defaultUnit,
    awarenessPost: `🌊 ${meta.example}${where}! ${idea.slice(0, 140)}${idea.length > 140 ? "…" : ""} Join us on Ocean Pulse and let's protect our coast together. #OceanPulse #SurfConnectProtect`,
  };
}

/**
 * Ocean Campaign Assistant: turns an idea into a structured, editable draft.
 * No statistics may be invented: every number in the prose must come from the idea.
 */
export function campaignAssistantTask(input: AssistantInput, actor?: string): AiTask<AssistantInput, AssistantOutput> {
  return {
    module: "campaign-assistant",
    input,
    actor,
    system:
      "You help community groups plan beach-protection campaigns. Write in English, warm and concrete. Never invent statistics, figures, partners, dates or scientific claims. Never encourage touching hazardous or unknown waste. Keep the title under 70 characters, the description under 900 characters, the objective under 250 characters and the post under 280 characters.",
    prompt: (i) =>
      `Campaign idea: """${i.idea}"""\n${i.type ? `Campaign type chosen: ${i.type}\n` : ""}${i.place ? `Place: ${i.place}\n` : ""}Pick the best type among ${CAMPAIGN_TYPES.join(", ")}; propose a measurable goal (goalTarget + goalUnit among ${GOAL_UNITS.join(", ")}); and write a short awareness post for social media.`,
    schema: output,
    guard: (o, i) => {
      if (o.goalTarget < 1 || o.goalTarget > 100_000) return "goal out of range";
      if (o.title.length > 80 || o.objective.length > 300 || o.description.length > 2000) return "too long";
      const sources = [i.idea, i.place ?? ""];
      for (const text of [o.title, o.description, o.objective, o.awarenessPost]) if (!isGrounded(text, sources)) return "invented figure";
      return null;
    },
    fallback: rulesDraft,
    maxTokens: 8000,
  };
}
