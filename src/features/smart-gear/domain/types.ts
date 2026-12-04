/** A product fact always keeps the JSON path it was read from (provenance). */
export type Fact = { label: string; value: string; source: string };

export type SectionId =
  | "overview"
  | "benefits"
  | "materials"
  | "sizes"
  | "packs"
  | "care"
  | "durability"
  | "usage"
  | "environment"
  | "comfort"
  | "frame"
  | "fork"
  | "cockpit"
  | "transmission"
  | "brakes"
  | "wheels"
  | "tyres"
  | "position"
  | "weight"
  | "box"
  | "size_guide"
  | "maintenance"
  | "protection"
  | "specs"
  | "warranty"
  | "reviews";

export type Section = {
  id: SectionId;
  title: string;
  /** Short structured facts (label/value). */
  facts: Fact[];
  /** Free text from the data, kept verbatim. */
  texts: Fact[];
};

export type SizeMatrixRow = { label: string; source: string; values: Record<string, string | null> };
export type SizeMatrix = { sizes: string[]; rows: SizeMatrixRow[]; uncovered: string[] };

export type Complexity = "simple" | "technical";
export type ComplexityProfile = {
  level: Complexity;
  componentSections: number;
  numericSpecs: number;
  sizeMatrixRows: number;
};

export type ProductFacts = {
  slug: string;
  name: string;
  brand: string;
  nature: string;
  category: string;
  catchline: string;
  images: string[];
  price: { min: number; max: number; currency: string } | null;
  rating: { value: number; count: number } | null;
  colors: Array<{ label: string; hexa: string }>;
  sizes: string[];
  practiceLevels: string[];
  sports: string[];
  sections: Section[];
  sizeMatrix: SizeMatrix | null;
  manualUrl: string | null;
  complexity: ComplexityProfile;
};
