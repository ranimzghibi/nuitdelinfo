import type { Complexity, ProductFacts, SectionId } from "./types";

export const LEVELS = ["beginner", "intermediate", "expert"] as const;
export type Level = (typeof LEVELS)[number];

export type Block = { id: SectionId | "size_matrix"; mode: "summary" | "full" };
export type Layout = {
  blocks: Block[];
  glossary: boolean;
  sources: boolean;
  /** Teaser shown when content is hidden at this level. */
  hiddenHint: string | null;
};

const S = (id: Block["id"]): Block => ({ id, mode: "summary" });
const F = (id: Block["id"]): Block => ({ id, mode: "full" });

/**
 * Structure per (complexity, level). Levels change what is shown, in which
 * order and how deep — not just the wording.
 */
const PLANS: Record<Complexity, Record<Level, Omit<Layout, "blocks"> & { blocks: Block[] }>> = {
  simple: {
    beginner: {
      blocks: [S("overview"), S("benefits"), F("sizes"), F("packs"), S("care"), S("usage")],
      glossary: true,
      sources: false,
      hiddenHint: "Materials, tests and footprint are in the Intermediate and Expert views.",
    },
    intermediate: {
      blocks: [F("overview"), F("benefits"), F("materials"), F("comfort"), F("sizes"), F("packs"), F("care"), S("durability"), S("environment"), F("reviews")],
      glossary: true,
      sources: false,
      hiddenHint: "The full specification table and data sources are in the Expert view.",
    },
    expert: {
      blocks: [F("specs"), F("materials"), F("comfort"), F("sizes"), F("packs"), F("care"), F("durability"), F("environment"), F("warranty"), F("usage"), F("reviews")],
      glossary: false,
      sources: true,
      hiddenHint: null,
    },
  },
  technical: {
    beginner: {
      blocks: [S("overview"), S("benefits"), F("size_guide"), F("usage"), F("box"), S("maintenance")],
      glossary: true,
      sources: false,
      hiddenHint: "Components (transmission, brakes, wheels…) are explained in the Intermediate and Expert views.",
    },
    intermediate: {
      blocks: [F("overview"), F("benefits"), S("frame"), S("transmission"), S("brakes"), S("wheels"), S("tyres"), F("size_guide"), F("weight"), F("maintenance"), S("protection"), F("reviews")],
      glossary: true,
      sources: false,
      hiddenHint: "Per-size geometry values, cockpit and full specifications are in the Expert view.",
    },
    expert: {
      blocks: [F("specs"), F("size_matrix"), F("frame"), F("fork"), F("cockpit"), F("transmission"), F("brakes"), F("wheels"), F("tyres"), F("position"), F("weight"), F("box"), F("durability"), F("maintenance"), F("protection"), F("warranty"), F("usage"), F("reviews")],
      glossary: false,
      sources: true,
      hiddenHint: null,
    },
  },
};

/** Layout for a product at a level; blocks whose data is missing are dropped. */
export function layoutFor(product: ProductFacts, level: Level): Layout {
  const plan = PLANS[product.complexity.level][level];
  const available = new Set<Block["id"]>(product.sections.map((s) => s.id));
  if (product.sizeMatrix) available.add("size_matrix");
  return { ...plan, blocks: plan.blocks.filter((b) => available.has(b.id)) };
}

/** Rules-based summary: the first sentence(s) of the source text, verbatim. */
export function summarize(text: string, sentences = 1): string {
  const parts = text
    .replace(/\s*\n+\s*/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  return parts.slice(0, sentences).join(" ");
}
