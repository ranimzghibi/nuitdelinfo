import type { SectionId } from "./types";

export const SECTION_TITLE: Record<SectionId, string> = {
  overview: "Overview",
  benefits: "Key benefits",
  materials: "Materials",
  sizes: "Sizes",
  packs: "Packs",
  care: "Care",
  durability: "Durability & tests",
  usage: "Use",
  environment: "Environmental footprint",
  comfort: "Comfort",
  frame: "Frame",
  fork: "Fork",
  cockpit: "Cockpit (handlebar & stem)",
  transmission: "Transmission",
  brakes: "Braking",
  wheels: "Wheels",
  tyres: "Tyres",
  position: "Saddle & seatpost",
  weight: "Weight",
  box: "In the box",
  size_guide: "Size guide",
  maintenance: "Maintenance",
  protection: "Frame protection",
  specs: "Technical specifications",
  warranty: "Warranty",
  reviews: "Reviews",
};

/** Component sections that make a product "technical". */
export const COMPONENT_SECTIONS: SectionId[] = ["frame", "fork", "cockpit", "transmission", "brakes", "wheels", "tyres", "position"];

/** Keyword rules on the (French) Decathlon functionality titles, checked in order. */
const RULES: Array<[RegExp, SectionId]> = [
  [/choisir la taille|guide des tailles/i, "size_guide"],
  [/poids/i, "weight"],
  [/entretien/i, "maintenance"],
  [/protection/i, "protection"],
  [/petites choses|livr[ée]|boite|boîte/i, "box"],
  [/fourche/i, "fork"],
  [/cadre/i, "frame"],
  [/cintre|potence|pilotage/i, "cockpit"],
  [/transmission|vitesses/i, "transmission"],
  [/frein/i, "brakes"],
  [/pneu/i, "tyres"],
  [/roue|jante/i, "wheels"],
  [/position|selle/i, "position"],
  [/gamme/i, "overview"],
  [/bouclette|confort|amorti/i, "comfort"],
];

export function classifyFunctionality(title: string): SectionId {
  for (const [re, id] of RULES) if (re.test(title)) return id;
  return "benefits";
}
