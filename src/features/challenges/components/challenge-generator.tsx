"use client";

import { Bot, FileText, Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-controls";
import type { GeneratorOutput } from "@/services/ai/modules/challenge-generator";
import { TEMPLATE_META } from "../domain/templates";
import { suggestChallengesAction } from "../server/generator-actions";
import type { ChallengeDraft } from "./challenge-form";

const FOCUS_LABEL = { cleanup: "More cleanups", awareness: "Raise awareness", exploration: "Document the coast", impact: "Reach our goals" } as const;

export function ChallengeGenerator({ hostGroupId, days, apply }: { hostGroupId: string; days: number; apply: (d: ChallengeDraft) => void }) {
  const [focus, setFocus] = useState<keyof typeof FOCUS_LABEL>("cleanup");
  const [result, setResult] = useState<{ data: GeneratorOutput; engine: "ai" | "rules" } | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <section aria-labelledby="generator-title" className="rounded-sm border border-teal-600/30 bg-teal-600/5 p-4">
      <h3 id="generator-title" className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="size-4 text-teal-600" aria-hidden /> Ocean Challenge Generator
      </h3>
      <p className="mt-1 mb-3 text-xs text-muted">Suggestions sized to your group&apos;s members and the duration below.</p>
      <div className="flex flex-wrap gap-2">
        <Select aria-label="Objective" className="w-auto" value={focus} onChange={(e) => setFocus(e.target.value as keyof typeof FOCUS_LABEL)}>
          {Object.entries(FOCUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <Button
          type="button"
          size="sm"
          className="h-11"
          disabled={pending || !hostGroupId}
          onClick={() =>
            startTransition(async () => {
              const res = await suggestChallengesAction({ hostGroupId, days, focus });
              if (!res.ok) return void toast.error(res.error);
              setResult(res.data);
            })
          }
        >
          {pending ? "Thinking…" : "Suggest challenges"}
        </Button>
      </div>
      {result && (
        <>
          <p className="mt-3 flex items-center gap-1 text-xs text-muted">
            {result.engine === "ai" ? <Bot className="size-3.5" aria-hidden /> : <FileText className="size-3.5" aria-hidden />}
            {result.engine === "ai" ? "AI-assisted suggestions" : "Rules-based suggestions"}
          </p>
          <ul className="mt-2 grid gap-2">
            {result.data.suggestions.map((s) => (
              <li key={s.template + s.title} className="flex flex-wrap items-center gap-3 rounded-sm bg-paper p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{s.title}</p>
                  <p className="text-xs text-muted">
                    Goal: {s.goalTarget} {TEMPLATE_META[s.template].unit} in {s.days} days
                  </p>
                </div>
                <Button type="button" size="sm" variant="secondary" onClick={() => apply({ template: s.template, title: s.title, description: s.description, goalTarget: s.goalTarget, days: s.days })}>
                  Use this
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
