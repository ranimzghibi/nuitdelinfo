export const REPORT_CATEGORIES = ["beach_litter", "floating_litter", "polluted_water", "bad_smell", "other"] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];
export type ReportStatus = "unverified" | "community_confirmed" | "organizer_verified";

export const CATEGORY_META: Record<ReportCategory, { label: string; hint: string; tone: "aqua" | "coral" | "sun" | "sand" }> = {
  beach_litter: { label: "Litter on the beach", hint: "Plastic, cans, cigarette butts, nets…", tone: "sun" },
  floating_litter: { label: "Floating litter", hint: "Waste drifting in the water.", tone: "aqua" },
  polluted_water: { label: "Visibly polluted water", hint: "Unusual colour, foam, oily film (visual only).", tone: "coral" },
  bad_smell: { label: "Bad smell", hint: "Sewage-like or chemical odour.", tone: "coral" },
  other: { label: "Other observation", hint: "Anything else worth flagging.", tone: "sand" },
};

export const STATUS_LABEL: Record<ReportStatus, string> = {
  unverified: "Unverified",
  community_confirmed: "Confirmed by the community",
  organizer_verified: "Verified by an organizer",
};

/** Litter observations feed the Plastic Fighter badge. */
export function reportTags(category: ReportCategory): string[] {
  return category === "beach_litter" || category === "floating_litter" ? ["plastic"] : [];
}

/** Shown wherever observations appear. */
export const OBSERVATION_DISCLAIMER =
  "Community observations are visual reports by volunteers. They are not scientific water-quality analyses and do not replace official bathing-water monitoring.";
