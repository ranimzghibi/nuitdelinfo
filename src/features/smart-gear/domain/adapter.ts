import { z } from "zod";
import { classifyFunctionality, COMPONENT_SECTIONS, SECTION_TITLE } from "./sections";
import { buildSizeMatrix, parseSizeRows } from "./size-matrix";
import type { ComplexityProfile, Fact, ProductFacts, Section, SectionId, SizeMatrix } from "./types";

/**
 * Minimal, lenient schema of a Decathlon supermodel JSON: only the fields we
 * read are declared; everything is optional so unknown products still load.
 */
const decathlonSchema = z
  .object({
    webLabel: z.string(),
    brandLabel: z.string().optional(),
    natureLabel: z.string().optional(),
    productNatureGroupLevel2: z.object({ label: z.string() }).optional(),
    catchline: z.string().optional(),
    designedFor: z.string().optional(),
    functionalities: z.array(z.object({ functionalityTitle: z.string(), functionalityValue: z.string() })).default([]),
    productBenefits: z.array(z.object({ productBenefitLabel: z.string(), productBenefitValue: z.string() })).default([]),
    structurationValues: z.array(z.object({ structurationTypeLabel: z.string(), structurationValueLabel: z.string() })).default([]),
    careSymbols: z.array(z.object({ careSymbolLabel: z.string() })).default([]),
    careInstructions: z.array(z.object({ name: z.string() })).default([]),
    maintenanceAdv: z.string().optional(),
    storageAdv: z.string().optional(),
    usageRestriction: z.string().optional(),
    labTests: z.string().optional(),
    guarantee: z.string().optional(),
    notice: z.string().optional(),
    communicationWeight: z.string().optional(),
    climateImpactKgCO2e: z.object({ total: z.string(), production: z.string(), transport: z.string(), use: z.string(), endOfLife: z.string() }).partial().optional(),
    reviews: z.object({ notation: z.number(), count: z.number() }).optional(),
    sports: z.array(z.object({ sportLabel: z.string() })).default([]),
    availableColors: z.array(z.object({ values: z.array(z.object({ label: z.string(), hexa: z.string() })) })).default([]),
    models: z
      .array(
        z.object({
          composition: z.string().optional(),
          colors: z.array(z.object({ colorLabel: z.string() })).default([]),
          medias: z.object({ images: z.object({ product: z.array(z.object({ url: z.string() })).default([]) }) }).optional(),
          skus: z.array(z.object({ size: z.string().optional(), price: z.number().optional(), currency: z.string().optional(), itemQuantity: z.number().optional() })).default([]),
        }),
      )
      .default([]),
  })
  .passthrough();

const NOT_APPLICABLE = /^non concern[ée]$/i;
const uniq = <T,>(xs: T[]) => [...new Set(xs)];
const stripHtml = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const fact = (label: string, value: string, source: string): Fact => ({ label, value: value.trim(), source });

function section(id: SectionId): Section {
  return { id, title: SECTION_TITLE[id], facts: [], texts: [] };
}

export function toProductFacts(slug: string, raw: unknown): ProductFacts {
  const p = decathlonSchema.parse(raw);
  const sections = new Map<SectionId, Section>();
  const get = (id: SectionId) => sections.get(id) ?? sections.set(id, section(id)).get(id)!;

  if (p.catchline) get("overview").texts.push(fact("Catchline", p.catchline, "catchline"));
  if (p.designedFor) get("usage").texts.push(fact("Designed for", stripHtml(p.designedFor), "designedFor"));

  const sizeRows = p.functionalities.flatMap((f, i) => {
    const id = classifyFunctionality(f.functionalityTitle);
    get(id).texts.push(fact(f.functionalityTitle, f.functionalityValue, `functionalities[${i}].functionalityValue`));
    return parseSizeRows(f.functionalityValue, f.functionalityTitle, `functionalities[${i}].functionalityValue`);
  });

  p.productBenefits.forEach((b, i) => get("benefits").facts.push(fact(b.productBenefitLabel, b.productBenefitValue, `productBenefits[${i}]`)));

  p.structurationValues.forEach((s, i) => {
    if (NOT_APPLICABLE.test(s.structurationValueLabel.trim())) return; // e-bike fields etc.
    get("specs").facts.push(fact(s.structurationTypeLabel, s.structurationValueLabel, `structurationValues[${i}]`));
  });

  const compositions = uniq(p.models.map((m) => m.composition).filter((c): c is string => Boolean(c)));
  compositions.forEach((c) => get("materials").facts.push(fact("Composition", c, "models[].composition")));

  p.careSymbols.forEach((c, i) => get("care").facts.push(fact("Care symbol", c.careSymbolLabel, `careSymbols[${i}].careSymbolLabel`)));
  p.careInstructions.forEach((c, i) => get("care").texts.push(fact("Instruction", c.name, `careInstructions[${i}].name`)));
  if (p.maintenanceAdv) get("maintenance").texts.push(fact("Maintenance advice", p.maintenanceAdv, "maintenanceAdv"));
  if (p.storageAdv) get("maintenance").texts.push(fact("Storage", p.storageAdv, "storageAdv"));
  if (p.usageRestriction) get("usage").facts.push(fact("Usage restriction", p.usageRestriction, "usageRestriction"));
  if (p.labTests) get("durability").texts.push(fact("Lab and field tests", p.labTests, "labTests"));
  if (p.guarantee) {
    const [first, ...rest] = p.guarantee.split(/\r?\n/);
    get("warranty").facts.push(fact("Guarantee (value as provided)", first, "guarantee"));
    if (rest.join(" ").trim()) get("warranty").texts.push(fact("Details", rest.join(" "), "guarantee"));
  }
  if (p.communicationWeight) get("weight").facts.push(fact("Communicated weight", p.communicationWeight, "communicationWeight"));

  const impact = p.climateImpactKgCO2e;
  if (impact?.total) {
    const kg = (v?: string) => (v ? `${Number(v).toFixed(2)} kg CO₂e` : "—");
    get("environment").facts.push(
      fact("Total climate impact", kg(impact.total), "climateImpactKgCO2e.total"),
      fact("Production", kg(impact.production), "climateImpactKgCO2e.production"),
      fact("Transport", kg(impact.transport), "climateImpactKgCO2e.transport"),
      fact("Use", kg(impact.use), "climateImpactKgCO2e.use"),
      fact("End of life", kg(impact.endOfLife), "climateImpactKgCO2e.endOfLife"),
    );
  }

  const skus = p.models.flatMap((m) => m.skus);
  const sizes = uniq(skus.map((s) => s.size).filter((s): s is string => Boolean(s)));
  if (sizes.length) get("sizes").facts.push(fact("Available sizes", sizes.join(", "), "models[].skus[].size"));
  const packs = uniq(skus.map((s) => s.itemQuantity).filter((q): q is number => typeof q === "number" && q > 1));
  packs.forEach((q) => get("packs").facts.push(fact("Items per pack", String(q), "models[].skus[].itemQuantity")));

  if (p.reviews) get("reviews").facts.push(fact("Average rating", `${p.reviews.notation} / 5 (${p.reviews.count} reviews)`, "reviews"));

  const prices = skus.map((s) => s.price).filter((n): n is number => typeof n === "number");
  const sizeMatrix: SizeMatrix | null = buildSizeMatrix(sizeRows, sizes);
  const componentSections = COMPONENT_SECTIONS.filter((id) => sections.has(id)).length;
  const numericSpecs = [...sections.values()].flatMap((s) => [...s.facts, ...s.texts]).reduce((n, f) => n + (f.value.match(/\d+(?:[.,]\d+)?\s?(?:mm|kg|g|bar|psi|T|°|cm|Wh)\b/gi)?.length ?? 0), 0);
  const complexity: ComplexityProfile = {
    componentSections,
    numericSpecs,
    sizeMatrixRows: sizeMatrix?.rows.length ?? 0,
    level: componentSections >= 3 || (sizeMatrix?.rows.length ?? 0) >= 3 || numericSpecs >= 15 ? "technical" : "simple",
  };

  return {
    slug,
    name: p.webLabel,
    brand: p.brandLabel ?? "",
    nature: p.natureLabel ?? "",
    category: p.productNatureGroupLevel2?.label ?? "",
    catchline: p.catchline ?? "",
    images: uniq(p.models.flatMap((m) => m.medias?.images.product.map((i) => i.url) ?? [])).slice(0, 8),
    price: prices.length ? { min: Math.min(...prices), max: Math.max(...prices), currency: skus.find((s) => s.currency)?.currency ?? "EUR" } : null,
    rating: p.reviews ? { value: p.reviews.notation, count: p.reviews.count } : null,
    colors: p.availableColors.flatMap((c) => c.values.map((v) => ({ label: v.label, hexa: v.hexa }))),
    sizes,
    practiceLevels: p.structurationValues.filter((s) => /niveau de pratique/i.test(s.structurationTypeLabel)).map((s) => s.structurationValueLabel),
    sports: uniq(p.sports.map((s) => s.sportLabel)),
    sections: [...sections.values()],
    sizeMatrix,
    manualUrl: p.notice && /^https:\/\//.test(p.notice) ? p.notice : null,
    complexity,
  };
}
