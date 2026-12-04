import { describe, expect, it } from "vitest";
import { MISSIONS } from "@/features/gamification/domain/activity";
import { BASE_DECK } from "./deck";
import { jackpotEffects, jackpotState } from "./jackpot";
import { drawCategory, spinAllowance, WHEEL_CATEGORIES, wheelOdds } from "./wheel";

const zero = { environmental: 0, learning: 0, community: 0, surf_knowledge: 0, smart_gear: 0 };
const all = new Set(WHEEL_CATEGORIES);

describe("Mission Wheel odds", () => {
  it("sum to 1 and are uniform for a new user", () => {
    const odds = wheelOdds(zero, all);
    expect(odds.reduce((a, o) => a + o.probability, 0)).toBeCloseTo(1, 10);
    expect(new Set(odds.map((o) => o.probability.toFixed(6))).size).toBe(1);
  });

  it("favour the categories the user has explored least", () => {
    const odds = wheelOdds({ ...zero, environmental: 9, smart_gear: 0 }, all);
    const p = (c: string) => odds.find((o) => o.category === c)!.probability;
    expect(p("smart_gear")).toBeGreaterThan(p("environmental"));
  });

  it("never lands on a category without missions left", () => {
    const odds = wheelOdds(zero, new Set(["learning"] as const));
    expect(drawCategory(odds, 0)).toBe("learning");
    expect(drawCategory(odds, 0.999999)).toBe("learning");
    expect(drawCategory(wheelOdds(zero, new Set()), 0.5)).toBeNull();
  });

  it("maps uniform numbers onto cumulative probabilities", () => {
    const odds = wheelOdds(zero, all); // 0.2 each
    expect(drawCategory(odds, 0.1)).toBe("environmental");
    expect(drawCategory(odds, 0.45)).toBe("community");
    expect(drawCategory(odds, 0.95)).toBe("smart_gear");
  });

  it("gives one free spin a day plus bonuses, capped", () => {
    expect(spinAllowance(0, 0)).toBe(1);
    expect(spinAllowance(5, 0)).toBe(3);
    expect(spinAllowance(5, 1)).toBe(4);
  });
});

describe("Community Jackpot", () => {
  it("tracks tiers and progress without any monetary reward", () => {
    expect(jackpotState(0)).toMatchObject({ reached: 0, progress: 0 });
    expect(jackpotState(625)).toMatchObject({ reached: 1, progress: 0.5 });
    expect(jackpotState(20000)).toMatchObject({ reached: 5, next: null, progress: 1 });
    expect(jackpotEffects(jackpotState(1200))).toEqual({ bonusSpin: 1, deckTier: 0 });
  });
});

describe("deck & missions", () => {
  it("every card has a named source and every wheel category has missions", () => {
    expect(BASE_DECK.every((c) => c.source.length > 5)).toBe(true);
    expect(new Set(BASE_DECK.map((c) => c.id)).size).toBe(BASE_DECK.length);
    for (const c of WHEEL_CATEGORIES) expect(MISSIONS.some((m) => m.category === c)).toBe(true);
  });
});
