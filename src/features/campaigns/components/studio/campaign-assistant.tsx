"use client";

import { Bot, Copy, FileText, Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form-controls";
import type { AssistantOutput } from "@/services/ai/modules/campaign-assistant";
import { assistCampaignAction } from "../../server/assistant-actions";
import type { Draft } from "./draft";

/** “Help me write it”: idea → structured draft the organizer can edit before publishing. */
export function CampaignAssistant({ draft, apply }: { draft: Draft; apply: (patch: Partial<Draft>) => void }) {
  const [idea, setIdea] = useState("");
  const [result, setResult] = useState<{ data: AssistantOutput; engine: "ai" | "rules"; note?: string } | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section aria-labelledby="assistant-title" className="rounded-sm border border-teal-600/30 bg-teal-600/5 p-4">
      <h3 id="assistant-title" className="flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="size-4 text-teal-600" aria-hidden /> Ocean Campaign Assistant
      </h3>
      <p className="mt-1 mb-3 text-xs text-muted">Describe your idea in your own words. You review and edit everything before publishing.</p>
      <Textarea
        aria-label="Your campaign idea"
        className="min-h-20"
        maxLength={400}
        placeholder="e.g. After the summer festival, clean the north end of the beach with our club and talk to families about cigarette butts."
        value={idea}
        onChange={(e) => setIdea(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          disabled={pending || idea.trim().length < 10}
          onClick={() =>
            startTransition(async () => {
              const res = await assistCampaignAction({ idea, type: draft.type });
              if (!res.ok) return void toast.error(res.error);
              setResult(res.data);
              const d = res.data.data;
              apply({ type: d.type, title: d.title, description: d.description, objective: d.objective, goalTarget: d.goalTarget, goalUnit: d.goalUnit });
              toast.success("Draft filled in — edit anything you like.");
            })
          }
        >
          <Sparkles /> {pending ? "Drafting…" : "Draft it for me"}
        </Button>
        {result && (
          <span className="flex items-center gap-1 text-xs text-muted">
            {result.engine === "ai" ? <Bot className="size-3.5" aria-hidden /> : <FileText className="size-3.5" aria-hidden />}
            {result.engine === "ai" ? "AI-assisted" : "Rules-based"}
            {result.note ? ` · ${result.note}` : ""}
          </span>
        )}
      </div>
      {result && (
        <div className="mt-4 rounded-sm bg-paper p-3">
          <p className="mb-1 text-xs font-semibold text-teal-600">Awareness post</p>
          <p className="text-sm whitespace-pre-line">{result.data.awarenessPost}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={async () => {
              await navigator.clipboard.writeText(result.data.awarenessPost);
              toast.success("Post copied.");
            }}
          >
            <Copy /> Copy post
          </Button>
        </div>
      )}
    </section>
  );
}
