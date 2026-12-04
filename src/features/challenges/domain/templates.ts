export const CHALLENGE_TEMPLATES = ["beach_guardians", "plastic_awareness", "ocean_explorer", "community_impact"] as const;
export type ChallengeTemplate = (typeof CHALLENGE_TEMPLATES)[number];

export const TEMPLATE_META: Record<ChallengeTemplate, { name: string; question: string; unit: string; rule: string }> = {
  beach_guardians: {
    name: "Beach Guardians Challenge",
    question: "Which group takes part in more beach cleanups?",
    unit: "verified cleanup attendances",
    rule: "Each member attendance at the group's beach cleanups, confirmed by an organizer, counts 1.",
  },
  plastic_awareness: {
    name: "Plastic Awareness Challenge",
    question: "Which group runs more awareness actions?",
    unit: "verified awareness actions",
    rule: "Each awareness, educational or waste-reduction campaign with verified results counts 1.",
  },
  ocean_explorer: {
    name: "Ocean Explorer Challenge",
    question: "Which group documents more spots and observations?",
    unit: "distinct spots documented",
    rule: "Distinct places documented by members through sessions and community-confirmed observations.",
  },
  community_impact: {
    name: "Community Impact Challenge",
    question: "Which group best reaches its collective goals?",
    unit: "% of goals reached",
    rule: "Average completion of the group's campaign goals, using verified results only (capped at 100% each).",
  },
};

export type ChallengePhase = "upcoming" | "active" | "finished";

export function phaseOf(c: { startsAt: Date; endsAt: Date }, now: Date): ChallengePhase {
  if (now < c.startsAt) return "upcoming";
  if (now <= c.endsAt) return "active";
  return "finished";
}
