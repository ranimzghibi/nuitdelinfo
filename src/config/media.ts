import manifest from "./media.json";

/**
 * Real photography (Wikimedia Commons, public domain / CC0 / CC BY / CC BY-SA).
 * Every file keeps author, licence and source; shown on /credits as required.
 */
export type MediaEntry = {
  slot: string;
  file: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  description: string;
};

export const MEDIA = manifest as MediaEntry[];

export type MediaSlot =
  | "surfer-wave"
  | "wave-break"
  | "cleanup-bags"
  | "cleanup-volunteers"
  | "reef-chromis"
  | "reef-colors"
  | "turtle"
  | "lagoon"
  | "tropical-beach"
  | "plastic-beach"
  | "sunset-surfers"
  | "aerial-ocean"
  | "plastic-coral"
  | "surf-barrel"
  | "surf-barrel-cutout";

const bySlot = new Map(MEDIA.map((m) => [m.slot, m]));

export function photo(slot: MediaSlot): MediaEntry {
  const entry = bySlot.get(slot);
  if (!entry) throw new Error(`Unknown media slot: ${slot}`);
  return entry;
}

/** Short attribution line for captions. */
export function credit(slot: MediaSlot): string {
  const m = photo(slot);
  return `Photo: ${m.author} · ${m.license}`;
}
