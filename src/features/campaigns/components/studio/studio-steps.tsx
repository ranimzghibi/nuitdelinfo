"use client";

import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { MapView } from "@/components/shared/map/map-view";
import { ImageUpload } from "@/components/shared/image-upload";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import type { SpotOption } from "@/features/spots/server/queries";
import { cn, formatDateTime } from "@/lib/utils";
import { CAMPAIGN_TYPE_META, CAMPAIGN_TYPES, GOAL_UNIT_LABEL, GOAL_UNITS } from "../../domain/types";
import { CampaignCard } from "../campaign-card";
import { CampaignCover, COVER_PRESETS, type CoverPreset } from "../campaign-cover";
import { SAFETY_ITEMS, type Draft, type DraftErrors } from "./draft";

type StepProps = {
  draft: Draft;
  errors: DraftErrors;
  set: <K extends keyof Draft>(key: K, value: Draft[K]) => void;
};

const aria = (id: string, error?: string) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : undefined,
});
const errs = (e?: string) => (e ? [e] : undefined);

export function TypeStep({ draft, errors, set, groups }: StepProps & { groups: Array<{ id: string; name: string }> }) {
  return (
    <div className="flex flex-col gap-6">
      <Field id="groupId" label="Organizing group" errors={errs(errors.groupId)}>
        <Select {...aria("groupId", errors.groupId)} value={draft.groupId} onChange={(e) => set("groupId", e.target.value)}>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      </Field>
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Campaign type</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {CAMPAIGN_TYPES.map((type) => (
            <label key={type} className="cursor-pointer">
              <input
                type="radio"
                name="type"
                value={type}
                checked={draft.type === type}
                onChange={() => {
                  set("type", type);
                  set("goalUnit", CAMPAIGN_TYPE_META[type].defaultUnit);
                }}
                className="peer sr-only"
              />
              <span className="block h-full rounded-sm border border-line p-4 transition-colors peer-checked:border-teal-600 peer-checked:bg-teal-600/10 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600">
                <span className="block font-medium">{CAMPAIGN_TYPE_META[type].label}</span>
                <span className="mt-1 block text-xs text-muted">{CAMPAIGN_TYPE_META[type].tagline}</span>
                <span className="mt-2 block text-xs text-teal-600">e.g. “{CAMPAIGN_TYPE_META[type].example}”</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function MissionStep({ draft, errors, set, assistant }: StepProps & { assistant?: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      {assistant}
      <Field id="title" label="Campaign name" errors={errs(errors.title)} hint={`e.g. ${CAMPAIGN_TYPE_META[draft.type].example}`}>
        <Input {...aria("title", errors.title)} value={draft.title} maxLength={80} onChange={(e) => set("title", e.target.value)} />
      </Field>
      <Field id="description" label="Description" errors={errs(errors.description)}>
        <Textarea {...aria("description", errors.description)} value={draft.description} maxLength={2000} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <Field id="objective" label="Environmental objective" errors={errs(errors.objective)} hint="What will be different for the beach?">
        <Input {...aria("objective", errors.objective)} value={draft.objective} maxLength={300} onChange={(e) => set("objective", e.target.value)} />
      </Field>
    </div>
  );
}

export function PlaceStep({ draft, errors, set, spots }: StepProps & { spots: SpotOption[] }) {
  const spot = spots.find((s) => s.id === draft.spotId);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="flex flex-col gap-5">
        <Field id="spotId" label="Beach" errors={errs(errors.spotId)}>
          <Select {...aria("spotId", errors.spotId)} value={draft.spotId} onChange={(e) => set("spotId", e.target.value)}>
            <option value="">Choose a beach…</option>
            {spots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.city}, {s.country}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="date" label="Date and start time" errors={errs(errors.date)}>
          <Input {...aria("date", errors.date)} type="datetime-local" value={draft.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field id="durationMinutes" label="Estimated duration (minutes)" errors={errs(errors.durationMinutes)}>
          <Input
            {...aria("durationMinutes", errors.durationMinutes)}
            type="number"
            min={15}
            max={1440}
            step={15}
            value={draft.durationMinutes}
            onChange={(e) => set("durationMinutes", Number(e.target.value))}
          />
        </Field>
      </div>
      <MapView
        className="h-64 md:h-full md:min-h-64"
        markers={spots.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, label: s.name, detail: s.city, active: s.id === draft.spotId, tone: s.id === draft.spotId ? "sun" : "aqua" }))}
        center={spot ? { lat: spot.lat, lng: spot.lng } : undefined}
        zoom={spot ? 11 : 5}
      />
    </div>
  );
}

export function GoalStep({ draft, errors, set }: StepProps) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field id="maxParticipants" label="Maximum participants" errors={errs(errors.maxParticipants)}>
        <Input {...aria("maxParticipants", errors.maxParticipants)} type="number" min={1} max={500} value={draft.maxParticipants} onChange={(e) => set("maxParticipants", Number(e.target.value))} />
      </Field>
      <div className="hidden sm:block" />
      <Field id="goalTarget" label="Measurable collective goal" errors={errs(errors.goalTarget)}>
        <Input {...aria("goalTarget", errors.goalTarget)} type="number" min={1} value={draft.goalTarget} onChange={(e) => set("goalTarget", Number(e.target.value))} />
      </Field>
      <Field id="goalUnit" label="Unit">
        <Select id="goalUnit" value={draft.goalUnit} onChange={(e) => set("goalUnit", e.target.value as Draft["goalUnit"])}>
          {GOAL_UNITS.map((u) => (
            <option key={u} value={u}>
              {GOAL_UNIT_LABEL[u]}
            </option>
          ))}
        </Select>
      </Field>
      <p className="text-sm text-muted sm:col-span-2">
        Goal: <strong className="text-ink">{draft.goalTarget} {GOAL_UNIT_LABEL[draft.goalUnit]}</strong>. Results are declared by an
        organizer after the action and verified by a second organizer — nothing is counted in advance.
      </p>
    </div>
  );
}

export function CoverStep({ draft, set }: StepProps) {
  const uploaded = draft.coverImage.startsWith("/api/uploads/") ? draft.coverImage : undefined;
  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Choose an artwork</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(Object.keys(COVER_PRESETS) as CoverPreset[]).map((key) => (
            <label key={key} className="cursor-pointer">
              <input type="radio" name="cover" className="peer sr-only" checked={draft.coverImage === `preset:${key}`} onChange={() => set("coverImage", `preset:${key}`)} />
              <span className="block overflow-hidden rounded-sm border-2 border-transparent peer-checked:border-teal-600 peer-focus-visible:ring-2 peer-focus-visible:ring-ink">
                <CampaignCover cover={`preset:${key}`} className="h-20" />
              </span>
              <span className="mt-1 block text-center text-xs text-muted">{COVER_PRESETS[key].label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <ImageUpload name="coverUpload" label="…or upload your own photo" defaultValue={uploaded} onChange={(url) => set("coverImage", url ?? "preset:waves")} />
    </div>
  );
}

export function SafetyStep({ draft, errors, set }: StepProps) {
  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={errors.safety ? "safety-error" : undefined}>
      <legend className="mb-2 flex items-center gap-2 text-sm font-medium">
        <ShieldCheck className="size-5 text-teal-600" aria-hidden /> Safety framework for physical actions
      </legend>
      {SAFETY_ITEMS.map((item, i) => (
        <label key={item} className="flex cursor-pointer items-start gap-3 rounded-sm border border-line p-3 hover:border-line">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[#4DE0D0]"
            checked={draft.safety[i]}
            onChange={(e) => set("safety", draft.safety.map((v, j) => (j === i ? e.target.checked : v)))}
          />
          <span className="text-sm">{item}</span>
        </label>
      ))}
      <p className="text-xs text-muted">Provide gloves and bags, and plan sun and water breaks.</p>
      {errors.safety && (
        <p id="safety-error" role="alert" className="text-xs text-coral-600">
          {errors.safety}
        </p>
      )}
    </fieldset>
  );
}

export function PreviewStep({ draft, groupName, spot }: { draft: Draft; groupName: string; spot?: SpotOption }) {
  const startsAt = draft.date ? new Date(draft.date) : new Date();
  return (
    <div className="grid gap-6 md:grid-cols-[18rem_1fr]">
      <CampaignCard
        linked={false}
        campaign={{
          id: "preview",
          title: draft.title || "Untitled campaign",
          type: draft.type,
          objective: draft.objective,
          startsAt,
          maxParticipants: draft.maxParticipants,
          registered: 0,
          coverImage: draft.coverImage,
          groupName,
          spotName: spot?.name ?? "—",
          spotCity: spot?.city ?? "",
        }}
      />
      <div className="flex flex-col gap-3">
      <dl className={cn("grid content-start gap-3 text-sm")}>
        {[
          ["Type", CAMPAIGN_TYPE_META[draft.type].label],
          ["When", draft.date ? `${formatDateTime(startsAt)} · ${draft.durationMinutes} min` : "—"],
          ["Where", spot ? `${spot.name}, ${spot.city}` : "—"],
          ["Goal", `${draft.goalTarget} ${GOAL_UNIT_LABEL[draft.goalUnit]}`],
          ["Capacity", `${draft.maxParticipants} participants`],
        ].map(([k, v]) => (
          <div key={k} className="grid grid-cols-[6rem_1fr] gap-2">
            <dt className="text-muted">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="rounded-sm bg-paper p-4 text-sm text-muted">{draft.description || "No description yet."}</p>
      </div>
    </div>
  );
}
