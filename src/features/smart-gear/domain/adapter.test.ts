import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { toProductFacts } from "./adapter";

const load = (file: string) => JSON.parse(readFileSync(path.join(process.cwd(), "data/catalog", file), "utf8"));
const socks = toProductFacts("chaussettes-rs-100", load("chaussettes-rs-100.json"));
const bike = toProductFacts("velo-gravel-grvl-af", load("velo-gravel-grvl-af.json"));
const sectionIds = (p: typeof socks) => p.sections.map((s) => s.id);

describe("Decathlon adapter — socks (real chaussettes.json)", () => {
  it("is classified as a simple product", () => {
    expect(socks.complexity.level).toBe("simple");
    expect(socks.sizeMatrix).toBeNull();
  });

  it("reads materials, sizes, packs, care and footprint from the data", () => {
    expect(socks.sizes).toEqual(["35/38", "39/42", "43/46"]);
    expect(sectionIds(socks)).toEqual(expect.arrayContaining(["materials", "sizes", "packs", "care", "durability", "environment", "comfort"]));
    const packs = socks.sections.find((s) => s.id === "packs")!.facts;
    expect(packs[0]).toMatchObject({ value: "3", source: "models[].skus[].itemQuantity" });
    const composition = socks.sections.find((s) => s.id === "materials")!.facts[0].value;
    expect(composition).toContain("79.0% Coton");
    expect(socks.sections.find((s) => s.id === "care")!.facts).toHaveLength(5);
    expect(socks.sections.find((s) => s.id === "environment")!.facts[0].value).toBe("1.45 kg CO₂e");
    expect(socks.price).toEqual({ min: 3, max: 3.99, currency: "EUR" });
  });
});

describe("Decathlon adapter — gravel bike (real velo.json)", () => {
  it("is classified as a technical product with component sections", () => {
    expect(bike.complexity.level).toBe("technical");
    expect(sectionIds(bike)).toEqual(expect.arrayContaining(["frame", "fork", "cockpit", "transmission", "brakes", "wheels", "tyres", "position", "size_guide", "weight", "box"]));
  });

  it("parses the per-size matrix from free text without inventing values", () => {
    const m = bike.sizeMatrix!;
    expect(m.sizes).toEqual(["XS", "S", "M", "L", "XL", "XXL"]);
    const row = (needle: RegExp) => m.rows.find((r) => needle.test(r.label))!;
    expect(row(/largeur du cintre/i).values).toMatchObject({ XS: "400 mm", M: "440 mm", L: "440 mm", XL: "460 mm" });
    expect(row(/longueur de potence/i).values.M).toBe("80 mm");
    expect(row(/manivelle/i).values).toMatchObject({ XS: "165 mm", S: "165 mm", M: "172,5 mm" });
    expect(row(/taille d'un v[ée]lo|choisir/i).values.M).toBe("173 - 180 cm");
    expect(m.uncovered).toEqual(["XXL"]); // sold, but the size guide stops at XL
  });

  it("drops not-applicable e-bike fields and keeps provenance", () => {
    const specs = bike.sections.find((s) => s.id === "specs")!.facts;
    expect(specs.some((f) => /non concern/i.test(f.value))).toBe(false);
    expect(specs.find((f) => f.label === "nombre de vitesse")).toMatchObject({ value: "12 vitesses", source: expect.stringMatching(/^structurationValues\[\d+\]$/) });
    expect(bike.manualUrl).toMatch(/^https:\/\/cdn\.decathlon-share\.com/);
    expect(bike.sections.find((s) => s.id === "usage")!.facts[0].value).toContain("110 Kg");
  });
});
