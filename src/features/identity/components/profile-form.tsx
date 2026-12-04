"use client";

import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Field, fieldAria, Input, Select } from "@/components/ui/form-controls";
import { fieldErrorsOf, useFormAction } from "@/hooks/use-form-action";
import type { SpotOption } from "@/features/spots/server/queries";
import { cn } from "@/lib/utils";
import { updateProfileAction } from "../server/actions";
import { AVATARS, GEAR_LEVELS, type Avatar, type GearLevel } from "../schema";
import { AVATAR_META, AvatarChip } from "./avatar-chip";

const LEVEL_COPY: Record<GearLevel, string> = {
  beginner: "Simple explanations, essentials first",
  intermediate: "Details, comparisons and usage tips",
  expert: "Full technical specifications",
};

type ProfileFormProps = {
  defaults: { displayName: string; avatar: Avatar; homeSpotId: string | null; gearLevel: GearLevel };
  spots: SpotOption[];
};

export function ProfileForm({ defaults, spots }: ProfileFormProps) {
  const [state, onSubmit, pending] = useFormAction(updateProfileAction);
  const errors = fieldErrorsOf(state);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <Field id="displayName" label="Display name" errors={errors.displayName}>
        <Input {...fieldAria("displayName", errors.displayName)} defaultValue={defaults.displayName} required />
      </Field>

      <fieldset>
        <legend className="mb-3 text-sm font-medium">Avatar chip</legend>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {AVATARS.map((avatar) => (
            <label key={avatar} className="group flex cursor-pointer flex-col items-center gap-1.5">
              <input
                type="radio"
                name="avatar"
                value={avatar}
                defaultChecked={defaults.avatar === avatar}
                className="peer sr-only"
              />
              <AvatarChip
                avatar={avatar}
                size="md"
                label=""
                className="transition-transform group-hover:scale-105 peer-checked:ring-2 peer-checked:ring-teal-600 peer-checked:ring-offset-2 peer-checked:ring-offset-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink"
              />
              <span className="text-[11px] text-muted">{AVATAR_META[avatar].label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field id="homeSpotId" label="Home spot" hint="Used to pre-fill sessions and reports.">
        <Select {...fieldAria("homeSpotId")} defaultValue={defaults.homeSpotId ?? ""}>
          <option value="">No home spot</option>
          {spots.map((spot) => (
            <option key={spot.id} value={spot.id}>
              {spot.name} — {spot.city}, {spot.country}
            </option>
          ))}
        </Select>
      </Field>

      <fieldset>
        <legend className="mb-1 text-sm font-medium">Gear knowledge level</legend>
        <p className="mb-3 text-xs text-muted">Smart Gear adapts product sheets to this level.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {GEAR_LEVELS.map((level) => (
            <label key={level} className="cursor-pointer">
              <input type="radio" name="gearLevel" value={level} defaultChecked={defaults.gearLevel === level} className="peer sr-only" />
              <span
                className={cn(
                  "block rounded-sm border border-line p-3 transition-colors peer-checked:border-teal-600 peer-checked:bg-teal-600/10 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600",
                )}
              >
                <span className="block text-sm font-medium capitalize">{level}</span>
                <span className="block text-xs text-muted">{LEVEL_COPY[level]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <FormMessage state={state} success="Profile saved." />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
