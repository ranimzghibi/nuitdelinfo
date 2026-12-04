import { describe, expect, it } from "vitest";
import { smartDescriptionTask } from "./smart-description";

const input = {
  level: "beginner" as const,
  product: "Vélo gravel SRAM Apex 1x12v",
  sections: [
    { id: "weight", title: "Weight", source: "Poids du vélo complet à 10,88 kg en taille M." },
    { id: "brakes", title: "Braking", source: "Freins à disque hydrauliques SRAM APEX D1 - 160mm à l'avant et à l'arrière. Puissants." },
  ],
};

describe("smart description task", () => {
  const task = smartDescriptionTask(input);

  it("accepts grounded rewrites (any decimal notation)", () => {
    expect(task.guard!({ sections: [{ id: "weight", text: "The bike weighs about 10.88 kg in size M." }] }, input)).toBeNull();
  });

  it("rejects invented numbers and unknown sections", () => {
    expect(task.guard!({ sections: [{ id: "weight", text: "Only 9 kg!" }] }, input)).toMatch(/invented number/);
    expect(task.guard!({ sections: [{ id: "price", text: "Cheap." }] }, input)).toMatch(/unknown section/);
  });

  it("falls back to verbatim first sentences (shorter for beginners)", () => {
    expect(task.fallback(input).sections[1].text).toBe("Freins à disque hydrauliques SRAM APEX D1 - 160mm à l'avant et à l'arrière.");
    const expert = smartDescriptionTask({ ...input, level: "expert" });
    expect(expert.fallback({ ...input, level: "expert" }).sections[1].text).toContain("Puissants.");
  });
});
