import { describe, expect, it } from "vitest";
import { earnedBadges, type LedgerFact } from "./badges";
import { levelFor, pointsFor, PHOTO_BONUS, POINT_RULES } from "./rules";

describe("pointsFor", () => {
  it("rewards a photo on an observation but never more than the bonus", () => {
    expect(pointsFor("report_submitted", { hasPhoto: true })).toBe(POINT_RULES.report_submitted.points + PHOTO_BONUS);
    expect(pointsFor("report_submitted")).toBe(POINT_RULES.report_submitted.points);
  });

  it("bounds mission points between 0 and 50", () => {
    expect(pointsFor("mission_completed", {}, 500)).toBe(50);
    expect(pointsFor("mission_completed", {}, -10)).toBe(0);
  });

  it("requires a second person for the high-value sources", () => {
    expect(POINT_RULES.campaign_attendance.autoValidate).toBe(false);
    expect(POINT_RULES.report_submitted.autoValidate).toBe(false);
  });
});

describe("levelFor", () => {
  it.each([
    [0, 1, "Ripple"],
    [49, 1, "Ripple"],
    [50, 2, "Swell"],
    [1600, 7, "Deep Ocean"],
    [99999, 7, "Deep Ocean"],
  ])("%i points → level %i (%s)", (points, level, name) => {
    expect(levelFor(points)).toMatchObject({ level, name });
  });

  it("reports progress toward the next level", () => {
    expect(levelFor(100)).toMatchObject({ nextAt: 150, progress: 0.5 });
    expect(levelFor(2000)).toMatchObject({ nextAt: null, progress: 1 });
  });
});

describe("earnedBadges", () => {
  const cleanup: LedgerFact = { source: "campaign_attendance", campaignType: "beach_cleanup", tags: ["plastic"] };

  it("awards nothing without validated facts", () => {
    expect(earnedBadges([])).toEqual([]);
  });

  it("awards First Wave on the first validated contribution", () => {
    expect(earnedBadges([{ source: "session_logged" }])).toEqual(["first_wave"]);
  });

  it("needs 3 verified cleanups for Beach Guardian (awareness days do not count)", () => {
    const awareness: LedgerFact = { source: "campaign_attendance", campaignType: "awareness" };
    expect(earnedBadges([cleanup, cleanup, awareness])).not.toContain("beach_guardian");
    expect(earnedBadges([cleanup, cleanup, cleanup])).toEqual(
      expect.arrayContaining(["beach_guardian", "plastic_fighter"]),
    );
  });

  it("awards Ocean Protector and Community Hero from their own sources", () => {
    const reports = Array.from({ length: 5 }, () => ({ source: "report_submitted" as const }));
    expect(earnedBadges(reports)).toContain("ocean_protector");
    expect(earnedBadges([{ source: "campaign_organized" }])).toContain("community_hero");
  });
});
