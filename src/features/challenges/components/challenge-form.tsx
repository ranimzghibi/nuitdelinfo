"use client";

import { useState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Field, fieldAria, Input, Select, Textarea } from "@/components/ui/form-controls";
import { fieldErrorsOf, useFormAction } from "@/hooks/use-form-action";
import { CHALLENGE_TEMPLATES, TEMPLATE_META, type ChallengeTemplate } from "../domain/templates";
import { createChallengeAction } from "../server/actions";
import { ChallengeGenerator } from "./challenge-generator";

export type ChallengeDraft = { template: ChallengeTemplate; title: string; description: string; goalTarget: number; days: number };

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export function ChallengeForm({
  myGroups,
  otherGroups,
}: {
  myGroups: Array<{ id: string; name: string }>;
  otherGroups: Array<{ id: string; name: string }>;
}) {
  const today = new Date();
  const [draft, setDraft] = useState<ChallengeDraft>({ template: "beach_guardians", title: TEMPLATE_META.beach_guardians.name, description: "", goalTarget: 10, days: 14 });
  const [hostGroupId, setHostGroupId] = useState(myGroups[0]?.id ?? "");
  const [mode, setMode] = useState<"invite" | "open">("invite");
  const [starts, setStarts] = useState(isoDate(today));
  const ends = isoDate(new Date(new Date(starts).getTime() + draft.days * 86_400_000));
  const [state, onSubmit, pending] = useFormAction(async (fd: FormData) => {
    fd.set("startsAt", new Date(`${starts}T00:00`).toISOString());
    fd.set("endsAt", new Date(`${ends}T23:59`).toISOString());
    return createChallengeAction(fd);
  });
  const errors = fieldErrorsOf(state);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <Field id="hostGroupId" label="Your group">
        <Select {...fieldAria("hostGroupId")} value={hostGroupId} onChange={(e) => setHostGroupId(e.target.value)}>
          {myGroups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      </Field>

      <ChallengeGenerator hostGroupId={hostGroupId} days={draft.days} apply={(d) => setDraft(d)} />

      <fieldset>
        <legend className="mb-3 text-sm font-medium">Challenge type</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {CHALLENGE_TEMPLATES.map((t) => (
            <label key={t} className="cursor-pointer">
              <input type="radio" name="template" value={t} checked={draft.template === t} onChange={() => setDraft((d) => ({ ...d, template: t, title: TEMPLATE_META[t].name }))} className="peer sr-only" />
              <span className="block h-full rounded-sm border border-line p-4 peer-checked:border-teal-600 peer-checked:bg-teal-600/10 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600">
                <span className="block font-medium">{TEMPLATE_META[t].name}</span>
                <span className="mt-1 block text-xs text-muted">{TEMPLATE_META[t].question}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Scoring rule: {TEMPLATE_META[draft.template].rule}</p>
      </fieldset>

      <Field id="title" label="Title" errors={errors.title}>
        <Input {...fieldAria("title", errors.title)} value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} maxLength={80} />
      </Field>
      <Field id="description" label="Description (optional)">
        <Textarea {...fieldAria("description")} className="min-h-20" value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} maxLength={600} />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Who takes part?</legend>
        <div className="flex flex-wrap gap-2">
          {(["invite", "open"] as const).map((m) => (
            <label key={m} className="cursor-pointer">
              <input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} className="peer sr-only" />
              <span className="inline-block rounded-full border border-line px-4 py-2 text-sm peer-checked:border-teal-600 peer-checked:bg-teal-600/15 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-600">
                {m === "invite" ? "Challenge a group" : "Open to the community"}
              </span>
            </label>
          ))}
        </div>
        <input type="hidden" name="openToCommunity" value={mode === "open" ? "true" : ""} />
        {mode === "invite" && (
          <Field id="opponentGroupId" label="Group to challenge" className="mt-3" errors={errors.opponentGroupId}>
            <Select {...fieldAria("opponentGroupId", errors.opponentGroupId)} defaultValue="">
              <option value="">Choose a group…</option>
              {otherGroups.filter((g) => g.id !== hostGroupId).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="starts" label="Starts on">
          <Input id="starts" type="date" value={starts} onChange={(e) => setStarts(e.target.value)} />
        </Field>
        <Field id="days" label="Duration (days)" errors={errors.endsAt}>
          <Input id="days" type="number" min={1} max={92} value={draft.days} onChange={(e) => setDraft((d) => ({ ...d, days: Number(e.target.value) }))} />
        </Field>
        <Field id="goalTarget" label={`Goal (${TEMPLATE_META[draft.template].unit})`} errors={errors.goalTarget}>
          <Input {...fieldAria("goalTarget", errors.goalTarget)} type="number" min={1} value={draft.goalTarget} onChange={(e) => setDraft((d) => ({ ...d, goalTarget: Number(e.target.value) }))} />
        </Field>
      </div>
      <p className="text-xs text-muted">Ends on {ends}. Results are computed from verified data and frozen at the end date.</p>

      <FormMessage state={state && !state.ok ? state : null} />
      <div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Launching…" : "Launch challenge"}
        </Button>
      </div>
    </form>
  );
}
