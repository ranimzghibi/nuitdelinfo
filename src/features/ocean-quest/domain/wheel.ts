import type { MissionCategory } from "@/features/gamification/domain/activity";

export const WHEEL_CATEGORIES: MissionCategory[] = ["environmental", "learning", "community", "surf_knowledge", "smart_gear"];

export type Odds = Array<{ category: MissionCategory; probability: number }>;

/**
 * Personalised odds: categories the user has explored least weigh more
 * (weight = 1 + 2 / (1 + recent actions)). Categories with no mission left
 * to assign get probability 0. Probabilities sum to 1 and are shown to the user.
 */
export function wheelOdds(recentActions: Record<MissionCategory, number>, available: Set<MissionCategory>): Odds {
  const weights = WHEEL_CATEGORIES.map((c) => (available.has(c) ? 1 + 2 / (1 + Math.max(0, recentActions[c] ?? 0)) : 0));
  const total = weights.reduce((a, w) => a + w, 0);
  return WHEEL_CATEGORIES.map((category, i) => ({ category, probability: total > 0 ? weights[i] / total : 0 }));
}

/** Picks a category from the odds with a uniform number in [0, 1) (crypto-backed on the server). */
export function drawCategory(odds: Odds, uniform: number): MissionCategory | null {
  let acc = 0;
  for (const o of odds) {
    acc += o.probability;
    if (uniform < acc) return o.category;
  }
  return [...odds].reverse().find((o) => o.probability > 0)?.category ?? null;
}

/** One free spin per day, +1 per validated contribution today, + community bonus; max 4. */
export function spinAllowance(validatedToday: number, jackpotBonus: number): number {
  return Math.min(4, 1 + Math.min(2, validatedToday) + jackpotBonus);
}
