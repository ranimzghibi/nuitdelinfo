import { describe, expect, it } from "vitest";
import { contrastRatio, palette } from "./palette";

const AA_BODY = 4.5;
const AA_LARGE = 3;

describe("brand palette contrast (WCAG AA)", () => {
  it.each([
    ["ink on canvas", palette.ink, palette.canvas],
    ["ink on paper", palette.ink, palette.paper],
    ["muted on canvas", palette.muted, palette.canvas],
    ["muted on paper", palette.muted, palette.paper],
    ["teal on canvas", palette.teal, palette.canvas],
    ["teal on paper", palette.teal, palette.paper],
    ["coral on canvas", palette.coral, palette.canvas],
    ["gold on canvas", palette.gold, palette.canvas],
    ["white on water", palette.white, palette.water],
    ["white on deep water", palette.white, palette.waterDeep],
    ["white on teal (buttons)", palette.white, palette.teal],
  ])("%s passes AA for body text", (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_BODY);
  });

  it("bright teal is restricted to large display text and decoration", () => {
    const ratio = contrastRatio(palette.tealBright, palette.canvas);
    expect(ratio).toBeLessThan(AA_BODY);
    expect(ratio).toBeGreaterThanOrEqual(AA_LARGE);
  });

  it("is symmetric and bounded", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio(palette.ink, palette.paper)).toBeCloseTo(contrastRatio(palette.paper, palette.ink), 10);
  });
});
