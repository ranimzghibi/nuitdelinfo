export const CAMPAIGN_TYPES = [
  "beach_cleanup",
  "awareness",
  "community_surf_day",
  "waste_reduction",
  "educational",
] as const;
export type CampaignType = (typeof CAMPAIGN_TYPES)[number];

export const GOAL_UNITS = ["participants", "bags", "kg", "people_reached", "actions"] as const;
export type GoalUnit = (typeof GOAL_UNITS)[number];

export const UPDATE_KINDS = ["launch", "preparation", "update", "result", "photos", "upcoming"] as const;
export type UpdateKind = (typeof UPDATE_KINDS)[number];

export const WASTE_CATEGORIES = [
  "plastic",
  "cigarette_butts",
  "glass",
  "metal",
  "fishing_gear",
  "paper_cardboard",
  "textiles",
  "other",
] as const;
export type WasteCategory = (typeof WASTE_CATEGORIES)[number];

type TypeMeta = {
  label: string;
  tagline: string;
  /** Physical outings require the safety framework to be acknowledged. */
  physical: boolean;
  defaultUnit: GoalUnit;
  example: string;
};

export const CAMPAIGN_TYPE_META: Record<CampaignType, TypeMeta> = {
  beach_cleanup: {
    label: "Beach Cleanup",
    tagline: "Collective cleanup of a defined stretch of beach.",
    physical: true,
    defaultUnit: "bags",
    example: "Clean Our Beach",
  },
  awareness: {
    label: "Awareness Campaign",
    tagline: "Raise awareness about pollution with the public.",
    physical: false,
    defaultUnit: "people_reached",
    example: "Ocean Awareness Day",
  },
  community_surf_day: {
    label: "Community Surf Day",
    tagline: "A group surf session paired with an environmental action.",
    physical: true,
    defaultUnit: "participants",
    example: "One Beach, One Mission",
  },
  waste_reduction: {
    label: "Waste Reduction Challenge",
    tagline: "Commit to reducing everyday waste together.",
    physical: false,
    defaultUnit: "actions",
    example: "Plastic-Free Weekend",
  },
  educational: {
    label: "Educational Campaign",
    tagline: "Share knowledge and good practices.",
    physical: false,
    defaultUnit: "people_reached",
    example: "Protect Our Coast",
  },
};

export const GOAL_UNIT_LABEL: Record<GoalUnit, string> = {
  participants: "participants",
  bags: "bags of waste",
  kg: "kg of waste (estimated)",
  people_reached: "people reached",
  actions: "pledged actions",
};

export const UPDATE_KIND_LABEL: Record<UpdateKind, string> = {
  launch: "Launch",
  preparation: "Preparation",
  update: "Update",
  result: "Results",
  photos: "Photos",
  upcoming: "Next event",
};

export const WASTE_LABEL: Record<WasteCategory, string> = {
  plastic: "Plastic",
  cigarette_butts: "Cigarette butts",
  glass: "Glass",
  metal: "Metal / cans",
  fishing_gear: "Fishing gear",
  paper_cardboard: "Paper / cardboard",
  textiles: "Textiles",
  other: "Other",
};

/** Ledger tags used by badge rules (e.g. Plastic Fighter). */
export function impactTags(type: CampaignType): string[] {
  return type === "beach_cleanup" || type === "waste_reduction" ? ["plastic"] : [];
}
