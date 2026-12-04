import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { toProductFacts } from "./adapter";
import { termsIn } from "./glossary";
import { layoutFor, summarize } from "./layouts";

const load = (slug: string, file: string) => toProductFacts(slug, JSON.parse(readFileSync(path.join(process.cwd(), "data/catalog", file), "utf8")));
const socks = load("socks", "chaussettes-rs-100.json");
const bike = load("bike", "velo-gravel-grvl-af.json");
const ids = (l: ReturnType<typeof layoutFor>) => l.blocks.map((b) => b.id);

describe("adaptive layouts", () => {
  it("changes structure, not just wording, between levels", () => {
    const beginner = layoutFor(bike, "beginner");
    const expert = layoutFor(bike, "expert");
    expect(ids(beginner)).not.toContain("transmission");
    expect(ids(beginner)[0]).toBe("overview");
    expect(ids(expert)[0]).toBe("specs");
    expect(ids(expert)).toEqual(expect.arrayContaining(["size_matrix", "transmission", "cockpit", "brakes"]));
    expect(beginner.glossary && !beginner.sources).toBe(true);
    expect(expert.sources && !expert.glossary).toBe(true);
    expect(beginner.blocks.find((b) => b.id === "benefits")?.mode).toBe("summary");
  });

  it("uses a different, simpler plan for simple products and drops missing sections", () => {
    const beginner = layoutFor(socks, "beginner");
    expect(ids(beginner)).toEqual(["overview", "benefits", "sizes", "packs", "care", "usage"]);
    expect(ids(layoutFor(socks, "expert"))).not.toContain("size_matrix");
    expect(ids(layoutFor(socks, "intermediate"))).toContain("environment");
  });

  it("summarises with verbatim source sentences", () => {
    expect(summarize("Première phrase. Deuxième phrase.\nTroisième.")).toBe("Première phrase.");
    expect(summarize("A. B. C.", 2)).toBe("A. B.");
  });

  it("only explains terms that appear in the sheet", () => {
    expect(termsIn("Pneus tubeless ready, cassette 11/44").map((t) => t.term)).toEqual(["Tubeless", "Cassette"]);
    expect(termsIn("Chaussette en coton")).toEqual([]);
  });
});
