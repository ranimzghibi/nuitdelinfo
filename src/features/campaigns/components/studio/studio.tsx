"use client";

import { ArrowLeft, ArrowRight, Rocket } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { SpotOption } from "@/features/spots/server/queries";
import { cn } from "@/lib/utils";
import { createCampaignAction } from "../../server/actions";
import { CampaignAssistant } from "./campaign-assistant";
import { emptyDraft, stepOfField, stepsFor, validateStep, type Draft, type DraftErrors, type StepId } from "./draft";
import { CoverStep, GoalStep, MissionStep, PlaceStep, PreviewStep, SafetyStep, TypeStep } from "./studio-steps";

const STEP_TITLE: Record<StepId, string> = {
  type: "Type",
  mission: "Mission",
  place: "Place & time",
  goal: "Goal",
  cover: "Cover",
  safety: "Safety",
  preview: "Preview",
};

const STORAGE_KEY = "ocean-pulse:campaign-draft";

function loadDraft(fallback: Draft): Draft {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<Draft>), groupId: fallback.groupId } : fallback;
  } catch {
    return fallback;
  }
}

type StudioProps = {
  groups: Array<{ id: string; name: string }>;
  spots: SpotOption[];
  initialGroupId: string;
};

export function CampaignStudio({ groups, spots, initialGroupId }: StudioProps) {
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(initialGroupId));
  const [stepIndex, setStepIndex] = useState(0);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [restored, setRestored] = useState(false);

  // Restore a saved draft after mount (localStorage is client-only), then autosave.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from browser storage
    setDraft((d) => loadDraft(d));
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      /* storage unavailable: draft simply isn't persisted */
    }
  }, [draft, restored]);

  const steps = stepsFor(draft.type);
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const apply = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  function next() {
    const e = validateStep(step, draft);
    setErrors(e);
    if (Object.keys(e).length === 0) setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  }

  function publish() {
    for (const s of steps) {
      const e = validateStep(s, draft);
      if (Object.keys(e).length) {
        setErrors(e);
        setStepIndex(steps.indexOf(s));
        return;
      }
    }
    setServerError(null);
    startTransition(async () => {
      const result = await createCampaignAction({
        ...draft,
        startsAt: new Date(draft.date).toISOString(),
        safetyAck: draft.safety.every(Boolean),
      });
      if (result.ok) return;
      setServerError(result.error);
      const field = Object.keys(result.fieldErrors ?? {})[0];
      if (field) {
        setErrors({ [field === "startsAt" ? "date" : field]: result.fieldErrors?.[field]?.[0] } as DraftErrors);
        setStepIndex(Math.max(0, steps.indexOf(stepOfField(field))));
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <ol className="flex gap-1 overflow-x-auto pb-1" aria-label="Studio steps">
        {steps.map((s, i) => (
          <li key={s} className="flex-1">
            <button
              type="button"
              onClick={() => i < stepIndex && setStepIndex(i)}
              aria-current={i === stepIndex ? "step" : undefined}
              disabled={i > stepIndex}
              className={cn(
                "w-full min-w-20 border-t-2 pt-2 text-left text-xs transition-colors",
                i < stepIndex && "border-teal-600 text-teal-600 hover:text-teal-600",
                i === stepIndex && "border-ink/20 text-ink",
                i > stepIndex && "border-line text-muted",
              )}
            >
              <span className="tabular-nums">{i + 1}.</span> {STEP_TITLE[s]}
            </button>
          </li>
        ))}
      </ol>

      <section aria-labelledby="step-title" className="min-h-72">
        <h2 id="step-title" className="mb-5 font-display text-2xl">
          {STEP_TITLE[step]}
        </h2>
        {step === "type" && <TypeStep draft={draft} errors={errors} set={set} groups={groups} />}
        {step === "mission" && <MissionStep draft={draft} errors={errors} set={set} assistant={<CampaignAssistant draft={draft} apply={apply} />} />}
        {step === "place" && <PlaceStep draft={draft} errors={errors} set={set} spots={spots} />}
        {step === "goal" && <GoalStep draft={draft} errors={errors} set={set} />}
        {step === "cover" && <CoverStep draft={draft} errors={errors} set={set} />}
        {step === "safety" && <SafetyStep draft={draft} errors={errors} set={set} />}
        {step === "preview" && (
          <PreviewStep draft={draft} groupName={groups.find((g) => g.id === draft.groupId)?.name ?? ""} spot={spots.find((s) => s.id === draft.spotId)} />
        )}
      </section>

      {serverError && (
        <p role="alert" className="rounded-sm bg-coral-600/10 px-3 py-2 text-sm text-coral-600">
          {serverError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={() => setStepIndex((i) => Math.max(0, i - 1))} disabled={stepIndex === 0 || pending}>
            <ArrowLeft /> Back
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="text-muted"
            onClick={() => {
              setDraft(emptyDraft(initialGroupId));
              setStepIndex(0);
              setErrors({});
            }}
          >
            Discard draft
          </Button>
        </div>
        {step === "preview" ? (
          <Button type="button" size="lg" onClick={publish} disabled={pending}>
            <Rocket /> {pending ? "Publishing…" : "Publish campaign"}
          </Button>
        ) : (
          <Button type="button" onClick={next}>
            Next <ArrowRight />
          </Button>
        )}
      </div>
    </div>
  );
}
