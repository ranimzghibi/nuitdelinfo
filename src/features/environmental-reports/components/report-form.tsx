"use client";

import { Crosshair, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { ImageUpload } from "@/components/shared/image-upload";
import { MapView } from "@/components/shared/map/map-view";
import { Button } from "@/components/ui/button";
import { Field, fieldAria, Input, Select, Textarea } from "@/components/ui/form-controls";
import { fieldErrorsOf, useFormAction } from "@/hooks/use-form-action";
import type { SpotOption } from "@/features/spots/server/queries";
import { CATEGORY_META, REPORT_CATEGORIES } from "../domain";
import { createReportAction } from "../server/actions";

function nowLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ReportForm({ spots, homeSpotId }: { spots: SpotOption[]; homeSpotId: string | null }) {
  const home = spots.find((s) => s.id === homeSpotId);
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(home ? { lat: home.lat, lng: home.lng } : null);
  const [spotId, setSpotId] = useState(home?.id ?? "");
  const [hazardous, setHazardous] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [observedAt] = useState(nowLocal);
  const [state, onSubmit, pending] = useFormAction(async (fd: FormData) => {
    fd.set("observedAt", new Date(String(fd.get("observedAtLocal"))).toISOString());
    return createReportAction(fd);
  });
  const errors = fieldErrorsOf(state);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <fieldset>
        <legend className="mb-3 text-sm font-medium">What did you observe?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {REPORT_CATEGORIES.map((cat) => (
            <label key={cat} className="cursor-pointer">
              <input type="radio" name="category" value={cat} defaultChecked={cat === "beach_litter"} className="peer sr-only" />
              <span className="block rounded-sm border border-line p-3 peer-checked:border-teal-600 peer-checked:bg-teal-600/10 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600">
                <span className="block text-sm font-medium">{CATEGORY_META[cat].label}</span>
                <span className="block text-xs text-muted">{CATEGORY_META[cat].hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field id="description" label="Description" errors={errors.description}>
        <Textarea {...fieldAria("description", errors.description)} maxLength={1000} placeholder="What, how much, where exactly?" />
      </Field>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Field id="spotId" label="Nearest spot (optional)">
            <Select
              {...fieldAria("spotId")}
              value={spotId}
              onChange={(e) => {
                setSpotId(e.target.value);
                const s = spots.find((x) => x.id === e.target.value);
                if (s) setPoint({ lat: s.lat, lng: s.lng });
              }}
            >
              <option value="">Somewhere else</option>
              {spots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.city}
                </option>
              ))}
            </Select>
          </Field>
          <div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setGeoError(null);
                if (!navigator.geolocation) return setGeoError("Geolocation is not available on this device.");
                navigator.geolocation.getCurrentPosition(
                  (pos) => setPoint({ lat: Number(pos.coords.latitude.toFixed(5)), lng: Number(pos.coords.longitude.toFixed(5)) }),
                  () => setGeoError("Location permission denied — tap the map instead."),
                  { enableHighAccuracy: true, timeout: 10_000 },
                );
              }}
            >
              <Crosshair /> Use my location
            </Button>
            {geoError && <p className="mt-2 text-xs text-coral-600">{geoError}</p>}
          </div>
          <p className="text-xs text-muted">
            {point ? `Location: ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}` : "Tap the map to place the observation."}
          </p>
          {(errors.lat || errors.lng) && (
            <p role="alert" className="text-xs text-coral-600">
              Pick the location on the map.
            </p>
          )}
          <input type="hidden" name="lat" value={point?.lat ?? ""} />
          <input type="hidden" name="lng" value={point?.lng ?? ""} />
          <Field id="observedAtLocal" label="Observed at" errors={errors.observedAt}>
            <Input {...fieldAria("observedAtLocal", errors.observedAt)} type="datetime-local" defaultValue={observedAt} />
          </Field>
        </div>
        <MapView
          className="h-72"
          markers={point ? [{ id: "picked", lat: point.lat, lng: point.lng, label: "Your observation", tone: "coral", active: true }] : []}
          center={point ?? { lat: 39.5, lng: 4.5 }}
          zoom={point ? 13 : 4}
          onPick={(lat, lng) => {
            setPoint({ lat, lng });
            setSpotId("");
          }}
        />
      </div>

      <ImageUpload name="photo" label="Photo (optional)" />

      <label className="flex cursor-pointer items-start gap-3 rounded-sm border border-line p-3">
        <input type="checkbox" name="hazardous" value="true" checked={hazardous} onChange={(e) => setHazardous(e.target.checked)} className="mt-0.5 size-4 accent-[#FF7A6B]" />
        <span className="text-sm">Possibly hazardous or unknown waste (syringes, chemicals, drums, munitions…)</span>
      </label>
      {hazardous && (
        <p role="alert" className="flex gap-2 rounded-sm bg-coral-600/10 p-3 text-sm text-coral-600">
          <TriangleAlert className="size-5 shrink-0" aria-hidden />
          Do not touch it and keep people away. Alert the competent authorities (municipality, coastguard or emergency
          services). Your report helps, but it does not replace that call.
        </p>
      )}

      <FormMessage state={state && !state.ok ? state : null} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Report observation"}
      </Button>
    </form>
  );
}
