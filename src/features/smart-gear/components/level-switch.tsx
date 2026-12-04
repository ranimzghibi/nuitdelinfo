"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/utils";
import { LEVELS, type Level } from "../domain/layouts";
import { trackActivityAction } from "@/features/ocean-quest/server/actions";
import { setGearLevelAction } from "../server/actions";

const COPY: Record<Level, string> = { beginner: "Beginner", intermediate: "Intermediate", expert: "Expert" };

/** Switches the knowledge level: re-renders the sheet and remembers it on the profile. */
export function LevelSwitch({ level, signedIn }: { level: Level; signedIn: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  return (
    <div role="radiogroup" aria-label="Knowledge level" className="inline-flex rounded-full border border-line bg-paper p-1" aria-busy={pending}>
      {LEVELS.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={l === level}
          onClick={() =>
            startTransition(async () => {
              router.replace(`${pathname}?level=${l}`, { scroll: false });
              if (signedIn) {
                await setGearLevelAction({ level: l });
                await trackActivityAction({ event: "gear.level_changed" });
              }
            })
          }
          className={cn(
            "rounded-full px-4 py-2 text-sm transition-colors",
            l === level ? "bg-teal-600 text-ink" : "text-muted hover:text-ink",
          )}
        >
          {COPY[l]}
        </button>
      ))}
    </div>
  );
}
