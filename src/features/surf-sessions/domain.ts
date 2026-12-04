export const ACTIVITIES = ["surf", "bodyboard", "swimming", "kitesurf", "paddle", "fishing", "boating", "other"] as const;
export const PRODUCTS = [
  "sunscreen",
  "perfume_deodorant",
  "moisturizer",
  "makeup",
  "fuel",
  "cigarettes",
  "fertilizers_pesticides",
  "paints",
  "other",
] as const;
export const WAVE_SIZES = ["flat", "small", "medium", "big"] as const;
export const WINDS = ["none", "offshore", "cross", "onshore"] as const;
export const CLARITY = ["clear", "murky", "discolored"] as const;

export const ACTIVITY_LABEL: Record<(typeof ACTIVITIES)[number], string> = {
  surf: "Surf",
  bodyboard: "Bodyboard",
  swimming: "Swimming",
  kitesurf: "Kitesurf",
  paddle: "Paddle / SUP",
  fishing: "Fishing",
  boating: "Boating",
  other: "Other",
};

/** Products the waterman used that day (Surfrider brief list). */
export const PRODUCT_LABEL: Record<(typeof PRODUCTS)[number], string> = {
  sunscreen: "Sunscreen",
  perfume_deodorant: "Perfume / deodorant",
  moisturizer: "Moisturizer",
  makeup: "Make-up",
  fuel: "Fuel",
  cigarettes: "Cigarettes",
  fertilizers_pesticides: "Fertilizers / pesticides",
  paints: "Paints",
  other: "Other",
};

export const WAVE_LABEL = { flat: "Flat", small: "Small", medium: "Medium", big: "Big" } as const;
export const WIND_LABEL = { none: "No wind", offshore: "Offshore", cross: "Cross-shore", onshore: "Onshore" } as const;
export const CLARITY_LABEL = { clear: "Clear", murky: "Murky", discolored: "Discoloured" } as const;

/** Whole minutes between start and end; null when the order is wrong. */
export function durationMinutes(startedAt: Date, endedAt: Date): number | null {
  const minutes = Math.round((endedAt.getTime() - startedAt.getTime()) / 60_000);
  return minutes > 0 ? minutes : null;
}

/** Surfrider format: hh:mm. */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
