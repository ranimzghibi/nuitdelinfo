"use client";

import { Timer } from "lucide-react";
import { useState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Field, fieldAria, Input, Select, Textarea } from "@/components/ui/form-controls";
import { fieldErrorsOf, useFormAction } from "@/hooks/use-form-action";
import type { SpotOption } from "@/features/spots/server/queries";
import type { ActionResult } from "@/lib/errors/action";
import {
  ACTIVITIES,
  ACTIVITY_LABEL,
  CLARITY,
  CLARITY_LABEL,
  formatDuration,
  PRODUCT_LABEL,
  PRODUCTS,
  WAVE_LABEL,
  WAVE_SIZES,
  WIND_LABEL,
  WINDS,
} from "../domain";

export type SessionDefaults = {
  spotId: string;
  date: string;
  start: string;
  end: string;
  waveSize?: string | null;
  wind?: string | null;
  waterClarity?: string | null;
  conditionsNote?: string;
  peopleEstimate?: number | null;
  activities?: string[];
  swimmers?: number | null;
  practitioners?: number | null;
  boatsFishing?: number | null;
  boatsLeisure?: number | null;
  boatsSailing?: number | null;
  productsUsed?: string[];
};

const toIso = (date: string, time: string) => (date && time ? new Date(`${date}T${time}`).toISOString() : "");

function Chips({ name, options, labels, selected }: { name: string; options: readonly string[]; labels: Record<string, string>; selected: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <label key={opt} className="cursor-pointer">
          <input type="checkbox" name={`${name}[]`} value={opt} defaultChecked={selected.includes(opt)} className="peer sr-only" />
          <span className="inline-block rounded-full border border-line px-3 py-1.5 text-sm peer-checked:border-teal-600 peer-checked:bg-teal-600/15 peer-checked:text-teal-600 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600">
            {labels[opt]}
          </span>
        </label>
      ))}
    </div>
  );
}

/** Mobile-first session form. Times are converted to ISO in the browser's timezone before submit. */
export function SessionForm({
  spots,
  defaults,
  submit,
  submitLabel,
}: {
  spots: SpotOption[];
  defaults: SessionDefaults;
  submit: (fd: FormData) => Promise<ActionResult<unknown>>;
  submitLabel: string;
}) {
  const [times, setTimes] = useState({ date: defaults.date, start: defaults.start, end: defaults.end });
  const [state, onSubmit, pending] = useFormAction(async (fd: FormData) => {
    fd.set("startedAt", toIso(String(fd.get("date")), String(fd.get("start"))));
    fd.set("endedAt", toIso(String(fd.get("date")), String(fd.get("end"))));
    return submit(fd);
  });
  const errors = fieldErrorsOf(state);
  const minutes = times.date && times.start && times.end ? Math.round((new Date(`${times.date}T${times.end}`).getTime() - new Date(`${times.date}T${times.start}`).getTime()) / 60_000) : null;
  const num = (v?: number | null) => (v === null || v === undefined ? "" : v);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Field id="spotId" label="Spot" errors={errors.spotId}>
        <Select {...fieldAria("spotId", errors.spotId)} defaultValue={defaults.spotId}>
          <option value="">Choose a spot…</option>
          {spots.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} — {s.city}, {s.country}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.4fr_1fr_1fr]">
        <Field id="date" label="Date" className="col-span-2 sm:col-span-1" errors={errors.startedAt}>
          <Input {...fieldAria("date", errors.startedAt)} type="date" value={times.date} onChange={(e) => setTimes((t) => ({ ...t, date: e.target.value }))} required />
        </Field>
        <Field id="start" label="Start">
          <Input {...fieldAria("start")} type="time" value={times.start} onChange={(e) => setTimes((t) => ({ ...t, start: e.target.value }))} required />
        </Field>
        <Field id="end" label="End" errors={errors.endedAt}>
          <Input {...fieldAria("end", errors.endedAt)} type="time" value={times.end} onChange={(e) => setTimes((t) => ({ ...t, end: e.target.value }))} required />
        </Field>
      </div>
      <p className="flex items-center gap-2 text-sm text-muted" aria-live="polite">
        <Timer className="size-4 text-teal-600" aria-hidden />
        Duration: <strong className="text-ink tabular-nums">{minutes && minutes > 0 ? formatDuration(minutes) : "--:--"}</strong>
      </p>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Activities observed</legend>
        <Chips name="activities" options={ACTIVITIES} labels={ACTIVITY_LABEL} selected={defaults.activities ?? ["surf"]} />
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { id: "waveSize", label: "Waves", options: WAVE_SIZES, labels: WAVE_LABEL as Record<string, string>, value: defaults.waveSize },
          { id: "wind", label: "Wind", options: WINDS, labels: WIND_LABEL as Record<string, string>, value: defaults.wind },
          { id: "waterClarity", label: "Water (visual)", options: CLARITY, labels: CLARITY_LABEL as Record<string, string>, value: defaults.waterClarity },
        ].map((f) => (
          <Field key={f.id} id={f.id} label={f.label}>
            <Select {...fieldAria(f.id)} defaultValue={f.value ?? ""}>
              <option value="">—</option>
              {f.options.map((o) => (
                <option key={o} value={o}>
                  {f.labels[o]}
                </option>
              ))}
            </Select>
          </Field>
        ))}
      </div>
      <Field id="peopleEstimate" label="Approximate number of people in the water" errors={errors.peopleEstimate}>
        <Input {...fieldAria("peopleEstimate", errors.peopleEstimate)} type="number" min={0} inputMode="numeric" defaultValue={num(defaults.peopleEstimate)} />
      </Field>
      <Field id="conditionsNote" label="Conditions observed (optional)">
        <Textarea {...fieldAria("conditionsNote")} className="min-h-20" maxLength={500} defaultValue={defaults.conditionsNote ?? ""} />
      </Field>

      <details className="rounded-sm border border-line p-4 open:bg-paper">
        <summary className="cursor-pointer text-sm font-medium">Surfrider details (optional) — attendance and products used</summary>
        <div className="mt-4 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ["swimmers", "Swimmers", defaults.swimmers],
              ["practitioners", "Water-sport practitioners", defaults.practitioners],
              ["boatsFishing", "Fishing boats", defaults.boatsFishing],
              ["boatsLeisure", "Leisure boats", defaults.boatsLeisure],
              ["boatsSailing", "Sailing boats", defaults.boatsSailing],
            ].map(([id, label, value]) => (
              <Field key={id as string} id={id as string} label={label as string}>
                <Input {...fieldAria(id as string)} type="number" min={0} inputMode="numeric" defaultValue={num(value as number | null)} />
              </Field>
            ))}
          </div>
          <fieldset>
            <legend className="mb-2 text-sm">Products you used today</legend>
            <Chips name="productsUsed" options={PRODUCTS} labels={PRODUCT_LABEL} selected={defaults.productsUsed ?? []} />
            <p className="mt-2 text-xs text-muted">Helps Surfrider study what enters the water. Exported anonymously.</p>
          </fieldset>
        </div>
      </details>

      <FormMessage state={state && !state.ok ? state : null} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
