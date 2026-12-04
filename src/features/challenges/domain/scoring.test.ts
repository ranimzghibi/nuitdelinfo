import { describe, expect, it } from "vitest";
import { collectiveImpact, rankStandings, scoreFor, type GroupFacts } from "./scoring";
import { phaseOf } from "./templates";

const facts = (over: Partial<GroupFacts>): GroupFacts => ({
  groupId: "g",
  name: "G",
  attendedCleanups: 0,
  verifiedAwarenessActions: 0,
  documentedSpots: 0,
  goalRatios: [],
  ...over,
});

describe("scoreFor", () => {
  it.each([
    ["beach_guardians", facts({ attendedCleanups: 7 }), 7],
    ["plastic_awareness", facts({ verifiedAwarenessActions: 2 }), 2],
    ["ocean_explorer", facts({ documentedSpots: 5 }), 5],
    ["community_impact", facts({ goalRatios: [1, 0.5] }), 75],
    ["community_impact", facts({ goalRatios: [3, 1] }), 100], // over-achievement capped per campaign
    ["community_impact", facts({ goalRatios: [] }), 0],
  ] as const)("%s → %i", (template, f, expected) => {
    expect(scoreFor(template, f)).toBe(expected);
  });
});

describe("rankStandings", () => {
  it("ranks by score with shared ranks for ties and a stable name order", () => {
    const ranked = rankStandings([
      { groupId: "c", name: "Sousse Blue Wave", score: 4 },
      { groupId: "a", name: "Basque Coast Riders", score: 9 },
      { groupId: "b", name: "Hammamet Ocean Guardians", score: 4 },
      { groupId: "d", name: "Anglet Kids", score: 1 },
    ]);
    expect(ranked.map((r) => [r.name, r.rank])).toEqual([
      ["Basque Coast Riders", 1],
      ["Hammamet Ocean Guardians", 2],
      ["Sousse Blue Wave", 2],
      ["Anglet Kids", 4],
    ]);
  });
});

describe("collectiveImpact", () => {
  it("sums every group's verified facts", () => {
    expect(collectiveImpact([facts({ attendedCleanups: 3, goalRatios: [1] }), facts({ attendedCleanups: 2, documentedSpots: 4 })])).toEqual({
      attendedCleanups: 5,
      verifiedAwarenessActions: 0,
      documentedSpots: 4,
      campaignsAssessed: 1,
    });
  });
});

describe("phaseOf", () => {
  const c = { startsAt: new Date("2026-12-01"), endsAt: new Date("2026-12-10") };
  it("derives the phase from the period", () => {
    expect(phaseOf(c, new Date("2026-11-30"))).toBe("upcoming");
    expect(phaseOf(c, new Date("2026-12-05"))).toBe("active");
    expect(phaseOf(c, new Date("2026-12-11"))).toBe("finished");
  });
});
