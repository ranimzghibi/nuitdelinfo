import Image from "next/image";
import { photo, type MediaSlot } from "@/config/media";
import { cn } from "@/lib/utils";

/**
 * Cover presets keep their stored keys (`preset:<key>`) and labels; each now shows
 * a licensed photograph (credited on /credits) instead of generated artwork.
 */
export const COVER_PRESETS = {
  waves: { label: "Open swell", slot: "surf-barrel" },
  sunrise: { label: "Dawn patrol", slot: "sunset-surfers" },
  reef: { label: "Reef", slot: "reef-colors" },
  dunes: { label: "Dunes", slot: "tropical-beach" },
  night: { label: "Night tide", slot: "aerial-ocean" },
} as const satisfies Record<string, { label: string; slot: MediaSlot }>;

export type CoverPreset = keyof typeof COVER_PRESETS;

function presetOf(cover: string): CoverPreset | null {
  const key = cover.startsWith("preset:") ? cover.slice(7) : null;
  return key && key in COVER_PRESETS ? (key as CoverPreset) : null;
}

/** Campaign cover: an uploaded photo, or the preset's licensed photograph. */
export function CampaignCover({
  cover,
  className,
  alt = "",
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
}: {
  cover: string;
  className?: string;
  alt?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const preset = presetOf(cover);
  if (!preset) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- user upload served by our own route
      <img src={cover} alt={alt} loading="lazy" className={cn("h-full w-full object-cover", className)} />
    );
  }
  const media = photo(COVER_PRESETS[preset].slot);
  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-sky", className)}>
      <Image src={media.file} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
