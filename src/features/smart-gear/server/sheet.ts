import "server-only";
import { runAi, type Engine } from "@/services/ai";
import { smartDescriptionTask } from "@/services/ai/modules/smart-description";
import { termsIn } from "../domain/glossary";
import { layoutFor, type Level } from "../domain/layouts";
import type { Fact, ProductFacts, Section } from "../domain/types";

export type SheetBlock = {
  id: string;
  title: string;
  mode: "summary" | "full";
  text: string | null;
  facts: Fact[];
  verbatim: Fact[];
};

export type Sheet = {
  level: Level;
  blocks: SheetBlock[];
  engine: Engine;
  engineNote?: string;
  glossary: ReturnType<typeof termsIn>;
  showSources: boolean;
  hiddenHint: string | null;
};

const sourceText = (s: Section) => [...s.facts.map((f) => `${f.label}: ${f.value}`), ...s.texts.map((t) => t.value)].join("\n").slice(0, 1500);

/**
 * Builds the adaptive sheet: the layout decides structure (which sections, in
 * which order, how deep); the Smart Description module writes level-adapted
 * text from the facts only (rules-based summary when AI is unavailable).
 */
export async function buildSheet(product: ProductFacts, level: Level, actor?: string): Promise<Sheet> {
  const layout = layoutFor(product, level);
  const byId = new Map(product.sections.map((s) => [s.id, s]));
  const prose = layout.blocks
    .filter((b) => b.id !== "size_matrix" && b.id !== "specs" && b.id !== "sizes" && b.id !== "packs")
    .map((b) => byId.get(b.id as Section["id"])!)
    .filter((s) => s.texts.length > 0 || s.facts.length > 0);

  const ai = await runAi(
    smartDescriptionTask({ level, product: product.name, sections: prose.map((s) => ({ id: s.id, title: s.title, source: sourceText(s) })) }, actor),
  );
  const textById = new Map(ai.data.sections.map((s) => [s.id, s.text]));

  const blocks: SheetBlock[] = layout.blocks.map((b) => {
    if (b.id === "size_matrix") return { id: b.id, title: "Size-by-size values", mode: b.mode, text: null, facts: [], verbatim: [] };
    const s = byId.get(b.id)!;
    return {
      id: s.id,
      title: s.title,
      mode: b.mode,
      text: textById.get(s.id) ?? null,
      facts: b.mode === "summary" ? s.facts.slice(0, 3) : s.facts,
      verbatim: level === "expert" ? s.texts : [],
    };
  });

  const visibleText = blocks.flatMap((b) => [b.text ?? "", ...b.facts.map((f) => f.value), ...b.verbatim.map((v) => v.value)]).join("\n");
  return {
    level,
    blocks,
    engine: ai.engine,
    engineNote: ai.note,
    glossary: layout.glossary ? termsIn(visibleText) : [],
    showSources: layout.sources,
    hiddenHint: layout.hiddenHint,
  };
}
