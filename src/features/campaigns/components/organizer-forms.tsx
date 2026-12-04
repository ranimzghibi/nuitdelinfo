"use client";

import { useRef } from "react";
import { toast } from "sonner";
import { FormMessage } from "@/components/shared/form-message";
import { ImageUpload } from "@/components/shared/image-upload";
import { Button } from "@/components/ui/button";
import { Field, fieldAria, Input, Select, Textarea } from "@/components/ui/form-controls";
import { fieldErrorsOf, useFormAction } from "@/hooks/use-form-action";
import { UPDATE_KIND_LABEL, UPDATE_KINDS, WASTE_CATEGORIES, WASTE_LABEL, type GoalUnit } from "../domain/types";
import { declareImpactAction, postUpdateAction } from "../server/actions";

export function PostUpdateForm({ campaignId }: { campaignId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, onSubmit, pending] = useFormAction(async (fd: FormData) => {
    const result = await postUpdateAction(fd);
    if (result.ok) {
      toast.success("Update published to participants and the feed.");
      formRef.current?.reset();
    }
    return result;
  });
  const errors = fieldErrorsOf(state);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="campaignId" value={campaignId} />
      <Field id="kind" label="Type of update">
        <Select {...fieldAria("kind")} defaultValue="update">
          {UPDATE_KINDS.filter((k) => k !== "launch").map((k) => (
            <option key={k} value={k}>
              {UPDATE_KIND_LABEL[k]}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="body" label="Message" errors={errors.body}>
        <Textarea {...fieldAria("body", errors.body)} maxLength={1500} placeholder="Meeting point, what to bring, a thank-you…" />
      </Field>
      <ImageUpload name="image" label="Photo (optional)" />
      <FormMessage state={state && !state.ok ? state : null} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Publishing…" : "Publish update"}
        </Button>
      </div>
    </form>
  );
}

type ImpactDefaults = {
  participantsPresent: number;
  bagsCollected: number | null;
  estimatedKg: number | null;
  peopleReached: number | null;
  wasteCategories: string[];
  beforeImage: string | null;
  afterImage: string | null;
  comment: string;
};

export function DeclareImpactForm({
  campaignId,
  goalUnit,
  defaults,
}: {
  campaignId: string;
  goalUnit: GoalUnit;
  defaults: ImpactDefaults;
}) {
  const [state, onSubmit, pending] = useFormAction(async (fd: FormData) => {
    const result = await declareImpactAction(fd);
    if (result.ok) toast.success("Results declared. Ask a second organizer to verify them.");
    return result;
  });
  const errors = fieldErrorsOf(state);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="campaignId" value={campaignId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="participantsPresent" label="Participants present" errors={errors.participantsPresent}>
          <Input {...fieldAria("participantsPresent", errors.participantsPresent)} type="number" min={0} defaultValue={defaults.participantsPresent} required />
        </Field>
        <Field id="bagsCollected" label="Bags of waste collected" errors={errors.bagsCollected}>
          <Input {...fieldAria("bagsCollected", errors.bagsCollected)} type="number" min={0} defaultValue={defaults.bagsCollected ?? ""} />
        </Field>
        <Field id="estimatedKg" label="Estimated weight (kg)" errors={errors.estimatedKg} hint="An estimate — it is shown as such.">
          <Input {...fieldAria("estimatedKg", errors.estimatedKg)} type="number" min={0} step={0.5} defaultValue={defaults.estimatedKg ?? ""} />
        </Field>
        {(goalUnit === "people_reached" || defaults.peopleReached !== null) && (
          <Field id="peopleReached" label="People reached" errors={errors.peopleReached}>
            <Input {...fieldAria("peopleReached", errors.peopleReached)} type="number" min={0} defaultValue={defaults.peopleReached ?? ""} />
          </Field>
        )}
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Waste categories found</legend>
        <div className="flex flex-wrap gap-2">
          {WASTE_CATEGORIES.map((cat) => (
            <label key={cat} className="cursor-pointer">
              <input type="checkbox" name="wasteCategories[]" value={cat} defaultChecked={defaults.wasteCategories.includes(cat)} className="peer sr-only" />
              <span className="inline-block rounded-full border border-line px-3 py-1.5 text-sm peer-checked:border-teal-600 peer-checked:bg-teal-600/15 peer-checked:text-teal-600 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600">
                {WASTE_LABEL[cat]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <ImageUpload name="beforeImage" label="Before photo (optional)" defaultValue={defaults.beforeImage ?? undefined} />
        <ImageUpload name="afterImage" label="After photo (optional)" defaultValue={defaults.afterImage ?? undefined} />
      </div>
      <Field id="comment" label="Organizer comment" errors={errors.comment}>
        <Textarea {...fieldAria("comment", errors.comment)} maxLength={1500} defaultValue={defaults.comment} placeholder="What did you find? Anything reported to the authorities?" />
      </Field>
      <FormMessage state={state && !state.ok ? state : null} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Declare results"}
        </Button>
      </div>
    </form>
  );
}
