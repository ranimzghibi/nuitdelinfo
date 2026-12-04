import { z } from "zod";
import type { MissionCategory } from "@/features/gamification/domain/activity";
import { numbersIn } from "../guard";
import type { AiTask } from "../run";

export type OracleCandidate = { id: string; title: string; kind: string; category: MissionCategory };
export type OracleInput = { level: string; actions: Record<MissionCategory, number>; candidates: OracleCandidate[] };

const output = z.object({ cardIds: z.array(z.string()), intro: z.string() });
export type OracleOutput = z.infer<typeof output>;

function weakestFirst(actions: Record<MissionCategory, number>): MissionCategory[] {
  return (Object.keys(actions) as MissionCategory[]).sort((a, b) => actions[a] - actions[b] || a.localeCompare(b));
}

/** Deterministic hand: a card from the least-explored area, a safety card, then a science or gear card. */
function rules(i: OracleInput): OracleOutput {
  const picks: string[] = [];
  const take = (pred: (c: OracleCandidate) => boolean) => {
    const c = i.candidates.find((x) => pred(x) && !picks.includes(x.id));
    if (c) picks.push(c.id);
  };
  for (const cat of weakestFirst(i.actions)) {
    take((c) => c.category === cat);
    if (picks.length) break;
  }
  take((c) => c.kind === "safety");
  take((c) => c.kind === "gear" || c.kind === "science");
  while (picks.length < 3) {
    const before = picks.length;
    take(() => true);
    if (picks.length === before) break;
  }
  return { cardIds: picks.slice(0, 3), intro: "Three cards picked for the areas you have explored least — flip them to learn and unlock missions." };
}

/**
 * Quest Oracle: chooses (and frames) today's Mystery Cards for this user.
 * It may only pick from the curated deck; card contents are never generated.
 */
export function questOracleTask(input: OracleInput, actor?: string): AiTask<OracleInput, OracleOutput> {
  return {
    module: "quest-oracle",
    input,
    actor,
    system:
      "You are the Ocean Quest oracle, a playful casino-style host for an ocean-protection app. You choose cards from a fixed deck — never invent cards or facts. No betting, no money, no luck-based losses. Write in English.",
    prompt: (i) =>
      `Reader level: ${i.level}. Actions in the last two weeks per area: ${JSON.stringify(i.actions)}.\nDeck (choose exactly 3 distinct ids, favouring the least-explored areas and one safety card when available):\n${i.candidates
        .map((c) => `- ${c.id} [${c.kind}/${c.category}] ${c.title}`)
        .join("\n")}\nAlso write a one-sentence playful intro (no numbers) inviting the user to flip the cards.`,
    schema: output,
    guard: (o, i) => {
      const ids = new Set(i.candidates.map((c) => c.id));
      if (o.cardIds.length !== Math.min(3, i.candidates.length)) return "wrong number of cards";
      if (new Set(o.cardIds).size !== o.cardIds.length) return "duplicate cards";
      if (o.cardIds.some((id) => !ids.has(id))) return "card not in the deck";
      if (numbersIn(o.intro).size > 0) return "intro contains figures";
      return null;
    },
    fallback: rules,
    maxTokens: 4000,
  };
}
