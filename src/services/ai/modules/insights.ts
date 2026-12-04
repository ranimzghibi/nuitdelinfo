import { z } from "zod";
import { isGrounded } from "../guard";
import type { AiTask } from "../run";

export type InsightsInput = {
  sessions: number;
  observations: number;
  confirmedObservations: number;
  activeMembers: number;
  topCategory: { label: string; count: number } | null;
  topSpot: { label: string; total: number } | null;
  thisWeek: { sessions: number; observations: number };
  lastWeek: { sessions: number; observations: number };
  verifiedBags: number;
  declaredBags: number;
};

const output = z.object({ headline: z.string(), bullets: z.array(z.string()) });
export type InsightsOutput = z.infer<typeof output>;

const trend = (now: number, before: number) => (now > before ? "up" : now < before ? "down" : "stable");

function rules(i: InsightsInput): InsightsOutput {
  const bullets = [
    `${i.observations} community observations so far, ${i.confirmedObservations} of them confirmed by another member.`,
    i.topCategory ? `Most reported issue: ${i.topCategory.label.toLowerCase()} (${i.topCategory.count} reports).` : null,
    i.topSpot ? `Most active spot: ${i.topSpot.label} (${i.topSpot.total} sessions and observations).` : null,
    `Observations this week: ${i.thisWeek.observations} (${trend(i.thisWeek.observations, i.lastWeek.observations)} vs ${i.lastWeek.observations} last week).`,
    i.declaredBags > 0 ? `${i.declaredBags} bags are declared but still await a second organizer's verification.` : null,
  ].filter((b): b is string => Boolean(b));
  return {
    headline: `${i.sessions} sessions and ${i.observations} observations: ${i.activeMembers} members active this week.`,
    bullets: bullets.slice(0, 4),
  };
}

/** Ocean Insights: a readable summary of the computed aggregates — and nothing else. */
export function insightsTask(input: InsightsInput): AiTask<InsightsInput, InsightsOutput> {
  return {
    module: "insights",
    input,
    actor: "explore",
    system:
      "You summarise community data about beaches for volunteers. Use ONLY the figures given. Do not infer causes, health risks or water quality: these are visual community observations, not scientific measurements. Write in English, plain and positive.",
    prompt: (i) => `Aggregates (JSON): ${JSON.stringify(i)}\nWrite a one-sentence headline and 3-4 short bullet insights (trends, where attention is needed, what is verified vs declared).`,
    schema: output,
    guard: (o, i) => {
      if (o.bullets.length > 5) return "too many bullets";
      const source = JSON.stringify(i);
      for (const text of [o.headline, ...o.bullets]) if (!isGrounded(text, [source])) return "figure not in the data";
      if (/water quality|safe to swim|health risk|contaminat/i.test([o.headline, ...o.bullets].join(" "))) return "presents observations as water-quality analysis";
      return null;
    },
    fallback: rules,
    maxTokens: 6000,
  };
}
