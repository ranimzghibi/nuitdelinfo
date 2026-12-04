import { describe, expect, it } from "vitest";
import { MISSIONS } from "@/features/gamification/domain/activity";
import { tableCards } from "./table-cards";

const odds = [
  { category: "environmental" as const, probability: 0.1 },
  { category: "learning" as const, probability: 0.3 },
  { category: "community" as const, probability: 0.2 },
  { category: "surf_knowledge" as const, probability: 0.25 },
  { category: "smart_gear" as const, probability: 0.15 },
];

describe("tableCards", () => {
  it("puts active missions first and skips completed ones", () => {
    const mine = [
      { code: "com_campaign", status: "active", title: "Join a campaign", category: "community" as const, points: 15, href: "/campaigns" },
      { code: "env_report", status: "completed", title: "Report an observation", category: "environmental" as const, points: 15, href: "/reports/new" },
    ];
    const cards = tableCards(mine, odds);
    expect(cards[0]).toMatchObject({ code: "com_campaign", state: "active" });
    expect(cards.some((c) => c.code === "env_report" && c.state === "active")).toBe(false);
  });

  it("fills with real definitions, highest-odds categories first, without duplicates", () => {
    const cards = tableCards([], odds, 4);
    expect(cards.map((c) => c.category)).toEqual(["learning", "surf_knowledge", "community", "smart_gear"]);
    expect(new Set(cards.map((c) => c.code)).size).toBe(4);
    for (const c of cards) expect(MISSIONS.some((d) => d.code === c.code && d.title === c.title && d.points === c.points)).toBe(true);
  });

  it("never returns more than the requested number", () => {
    expect(tableCards([], odds, 2)).toHaveLength(2);
    expect(tableCards([], odds, 50).length).toBeLessThanOrEqual(MISSIONS.length);
  });
});
