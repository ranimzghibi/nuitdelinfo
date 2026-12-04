import { describe, expect, it } from "vitest";
import { emptyDraft, stepOfField, stepsFor, validateStep } from "./draft";

describe("campaign studio steps", () => {
  it("adds the safety step only for physical actions", () => {
    expect(stepsFor("beach_cleanup")).toContain("safety");
    expect(stepsFor("community_surf_day")).toContain("safety");
    expect(stepsFor("educational")).not.toContain("safety");
    expect(stepsFor("awareness").at(-1)).toBe("preview");
  });

  it("validates each step before moving on", () => {
    const now = new Date("2026-12-04T10:00:00");
    const draft = emptyDraft("g1");
    expect(Object.keys(validateStep("mission", draft, now))).toEqual(["title", "description", "objective"]);
    expect(validateStep("place", { ...draft, spotId: "s", date: "2026-12-01T10:00" }, now).date).toMatch(/future/);
    expect(validateStep("place", { ...draft, spotId: "s", date: "2026-12-06T10:00" }, now)).toEqual({});
    expect(validateStep("safety", draft, now).safety).toBeDefined();
    expect(validateStep("safety", { ...draft, safety: draft.safety.map(() => true) }, now)).toEqual({});
  });

  it("routes server field errors back to the owning step", () => {
    expect(stepOfField("startsAt")).toBe("place");
    expect(stepOfField("goalTarget")).toBe("goal");
    expect(stepOfField("safetyAck")).toBe("safety");
  });
});
