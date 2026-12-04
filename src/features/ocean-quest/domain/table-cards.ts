import { MISSIONS, type MissionCategory } from "@/features/gamification/domain/activity";

export type TableCard = {
  code: string;
  category: MissionCategory;
  title: string;
  points: number;
  href: string;
  state: "active" | "suggested";
};

type Mine = { code: string; status: string; title: string; category: MissionCategory; points: number; href: string };
type Odds = Array<{ category: MissionCategory; probability: number }>;

/**
 * Missions shown floating around the wheel: the user's active missions first,
 * then real mission definitions from the categories the personalised odds
 * favour (areas explored least), one per category before repeating.
 */
export function tableCards(mine: Mine[], odds: Odds, max = 4): TableCard[] {
  const cards: TableCard[] = [];
  const seen = new Set<string>();
  for (const m of mine) {
    if (cards.length >= max) return cards;
    if (m.status !== "active" || seen.has(m.code)) continue;
    seen.add(m.code);
    cards.push({ code: m.code, category: m.category, title: m.title, points: m.points, href: m.href, state: "active" });
  }
  const order = [...odds].sort((a, b) => b.probability - a.probability).map((o) => o.category);
  let added = true;
  while (cards.length < max && added) {
    added = false;
    for (const category of order) {
      if (cards.length >= max) break;
      const def = MISSIONS.find((d) => d.category === category && !seen.has(d.code));
      if (!def) continue;
      seen.add(def.code);
      cards.push({ code: def.code, category, title: def.title, points: def.points, href: def.href, state: "suggested" });
      added = true;
    }
  }
  return cards;
}
