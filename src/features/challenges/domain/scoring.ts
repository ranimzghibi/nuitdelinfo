import type { ChallengeTemplate } from "./templates";

/** Verified facts gathered for one group over the challenge period. */
export type GroupFacts = {
  groupId: string;
  name: string;
  attendedCleanups: number;
  verifiedAwarenessActions: number;
  documentedSpots: number;
  /** Completion of each assessed campaign goal, 0..1 (verified results only). */
  goalRatios: number[];
};

export function scoreFor(template: ChallengeTemplate, f: GroupFacts): number {
  switch (template) {
    case "beach_guardians":
      return f.attendedCleanups;
    case "plastic_awareness":
      return f.verifiedAwarenessActions;
    case "ocean_explorer":
      return f.documentedSpots;
    case "community_impact": {
      if (f.goalRatios.length === 0) return 0;
      const avg = f.goalRatios.reduce((a, r) => a + Math.min(1, Math.max(0, r)), 0) / f.goalRatios.length;
      return Math.round(avg * 100);
    }
  }
}

export type Standing = { groupId: string; name: string; score: number; rank: number };

/** Highest score first; ties share a rank ("1, 1, 3") and are listed by name for a stable order. */
export function rankStandings(rows: Array<{ groupId: string; name: string; score: number }>): Standing[] {
  const sorted = [...rows].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return sorted.map((row, i) => ({
    ...row,
    rank: i > 0 && sorted[i - 1].score === row.score ? sorted.findIndex((r) => r.score === row.score) + 1 : i + 1,
  }));
}

/** Combined impact of every participating group (the challenge is also cooperative). */
export function collectiveImpact(facts: GroupFacts[]) {
  return {
    attendedCleanups: facts.reduce((a, f) => a + f.attendedCleanups, 0),
    verifiedAwarenessActions: facts.reduce((a, f) => a + f.verifiedAwarenessActions, 0),
    documentedSpots: facts.reduce((a, f) => a + f.documentedSpots, 0),
    campaignsAssessed: facts.reduce((a, f) => a + f.goalRatios.length, 0),
  };
}
