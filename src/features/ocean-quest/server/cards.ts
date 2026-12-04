import "server-only";
import { listProducts } from "@/features/smart-gear/server/catalog";
import { BASE_DECK, type Card } from "../domain/deck";

/** Gear cards built from Decathlon facts at runtime (grounded by construction). */
function gearCards(): Card[] {
  const cards: Card[] = [];
  for (const p of listProducts()) {
    const env = p.sections.find((s) => s.id === "environment")?.facts.find((f) => f.source === "climateImpactKgCO2e.total");
    if (env) cards.push({ id: `gear-${p.slug}-co2`, kind: "gear", category: "smart_gear", suit: "♦", title: "Footprint check", body: `${p.name}: total climate impact of ${env.value}, according to the Decathlon product data.`, source: `Decathlon product data (${env.source})` });
    const restriction = p.sections.find((s) => s.id === "usage")?.facts.find((f) => f.source === "usageRestriction");
    if (restriction) cards.push({ id: `gear-${p.slug}-load`, kind: "gear", category: "smart_gear", suit: "♦", title: "Read the limits", body: `${p.name}: “${restriction.value}”.`, source: `Decathlon product data (${restriction.source})` });
    const care = p.sections.find((s) => s.id === "maintenance")?.texts.find((t) => /salin/i.test(t.value));
    if (care) cards.push({ id: `gear-${p.slug}-salt`, kind: "gear", category: "smart_gear", suit: "♦", title: "Salt air and gear", body: `${p.name}: “${care.value.replace(/\s*\n\s*/g, " ")}”`, source: `Decathlon product data (${care.source})` });
  }
  return cards;
}

export function fullDeck(deckTier: number): Card[] {
  return [...BASE_DECK.filter((c) => (c.tier ?? 0) <= deckTier), ...gearCards()];
}

export function cardById(id: string, deckTier = 99): Card | undefined {
  return fullDeck(deckTier).find((c) => c.id === id);
}
