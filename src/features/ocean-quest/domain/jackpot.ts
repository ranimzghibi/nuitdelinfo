/** Community Jackpot tiers: collective, non-monetary unlocks driven by validated points only. */
export const JACKPOT_TIERS = [
  { points: 250, reward: "Community chip frame on every avatar" },
  { points: 1000, reward: "+1 daily Mission Wheel spin for everyone" },
  { points: 2500, reward: "Deep Ocean Mystery Cards join the deck" },
  { points: 5000, reward: "Community Impact challenge opens to all groups" },
  { points: 10000, reward: "Ocean Pulse community celebration day" },
] as const;

export type JackpotState = {
  total: number;
  reached: number; // tiers reached
  next: (typeof JACKPOT_TIERS)[number] | null;
  progress: number; // 0..1 toward next tier
};

export function jackpotState(total: number): JackpotState {
  const reached = JACKPOT_TIERS.filter((t) => total >= t.points).length;
  const next = JACKPOT_TIERS[reached] ?? null;
  const floor = reached > 0 ? JACKPOT_TIERS[reached - 1].points : 0;
  return { total, reached, next, progress: next ? (total - floor) / (next.points - floor) : 1 };
}

/** Effects of reached tiers used elsewhere in Ocean Quest. */
export function jackpotEffects(state: JackpotState) {
  return { bonusSpin: state.reached >= 2 ? 1 : 0, deckTier: state.reached >= 3 ? 2 : 0 };
}
