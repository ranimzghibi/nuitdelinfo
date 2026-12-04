import { describe, expect, it } from "vitest";
import { campaignAssistantTask } from "./campaign-assistant";
import { challengeGeneratorTask, scaledGoal } from "./challenge-generator";
import { insightsTask, type InsightsInput } from "./insights";

describe("campaign assistant", () => {
  const task = campaignAssistantTask({ idea: "Nettoyer la plage après le festival avec 15 bénévoles", place: "Hammamet" });

  it("fallback picks the type from the idea and fills every field", () => {
    const draft = task.fallback(task.input);
    expect(draft.type).toBe("beach_cleanup");
    expect(draft.goalUnit).toBe("bags");
    expect(draft.title.length).toBeLessThanOrEqual(80);
    expect(draft.awarenessPost).toContain("#OceanPulse");
  });

  it("guard rejects invented statistics but accepts figures from the idea", () => {
    const ok = { ...task.fallback(task.input), description: "With 15 volunteers we clean the beach." };
    expect(task.guard!(ok, task.input)).toBeNull();
    expect(task.guard!({ ...ok, description: "8 million tonnes of plastic enter the ocean." }, task.input)).toBe("invented figure");
  });
});

describe("challenge generator", () => {
  const task = challengeGeneratorTask({ groupSize: 10, days: 28, focus: "exploration" });
  it("puts the focus template first and scales goals", () => {
    const out = task.fallback(task.input);
    expect(out.suggestions[0].template).toBe("ocean_explorer");
    expect(out.suggestions).toHaveLength(3);
    expect(scaledGoal("beach_guardians", 10, 28)).toBe(12);
  });
  it("rejects unrealistic goals or changed durations", () => {
    const s = { template: "beach_guardians" as const, title: "x", description: "y", goalTarget: 5000, days: 28 };
    expect(task.guard!({ suggestions: [s] }, task.input)).toBe("unrealistic goal");
    expect(task.guard!({ suggestions: [{ ...s, goalTarget: 5, days: 7 }] }, task.input)).toBe("duration changed");
  });
});

describe("ocean insights", () => {
  const input: InsightsInput = {
    sessions: 31,
    observations: 15,
    confirmedObservations: 11,
    activeMembers: 6,
    topCategory: { label: "Litter on the beach", count: 7 },
    topSpot: { label: "Boujaafar Beach", total: 9 },
    thisWeek: { sessions: 5, observations: 4 },
    lastWeek: { sessions: 6, observations: 3 },
    verifiedBags: 19,
    declaredBags: 6,
  };
  const task = insightsTask(input);
  it("fallback summarises the aggregates only", () => {
    const out = task.fallback(input);
    expect(out.headline).toContain("31 sessions");
    expect(task.guard!(out, input)).toBeNull();
  });
  it("rejects figures not in the data and water-quality claims", () => {
    expect(task.guard!({ headline: "42 sessions", bullets: [] }, input)).toBe("figure not in the data");
    expect(task.guard!({ headline: "The water is safe to swim", bullets: [] }, input)).toMatch(/water-quality/);
  });
});
