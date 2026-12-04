import { z } from "zod";
import { summarize, type Level } from "@/features/smart-gear/domain/layouts";
import { isGrounded } from "../guard";
import type { AiTask } from "../run";

export type DescriptionInput = {
  level: Level;
  product: string;
  sections: Array<{ id: string; title: string; source: string }>;
};

const output = z.object({ sections: z.array(z.object({ id: z.string(), text: z.string() })) });
export type DescriptionOutput = z.infer<typeof output>;

const STYLE: Record<Level, string> = {
  beginner: "Write for a beginner: 1-2 short sentences per section, everyday words, explain any technical term in plain language, essentials first.",
  intermediate: "Write for an intermediate user: 2-3 sentences per section, practical usage advice, mention what the feature changes in use.",
  expert: "Write for an expert: concise and precise, keep technical terms and specifications, no simplification.",
};

/**
 * Smart Description module: rewrites each visible section for the reader's
 * level, in English, from the product data only. The guard rejects any number
 * absent from that section's source, and any section id not requested.
 */
export function smartDescriptionTask(input: DescriptionInput, actor?: string): AiTask<DescriptionInput, DescriptionOutput> {
  return {
    module: "smart-description",
    input,
    actor,
    system:
      "You write product descriptions for a sports shop. Use ONLY the facts given for each section; never add specifications, numbers, materials, claims or comparisons that are not in the facts. If a section has little information, write less. Answer in English.",
    prompt: (i) =>
      `${STYLE[i.level]}\nProduct: ${i.product}\nRewrite each section below. Return one entry per section id.\n\n${i.sections
        .map((s) => `## ${s.id} — ${s.title}\n${s.source}`)
        .join("\n\n")}`,
    schema: output,
    guard: (o, i) => {
      const byId = new Map(i.sections.map((s) => [s.id, s.source]));
      for (const s of o.sections) {
        const source = byId.get(s.id);
        if (source === undefined) return `unknown section ${s.id}`;
        if (!isGrounded(s.text, [source, i.product])) return `invented number in ${s.id}`;
      }
      return null;
    },
    fallback: (i) => ({
      sections: i.sections.map((s) => ({ id: s.id, text: summarize(s.source, i.level === "beginner" ? 1 : 2) })),
    }),
    maxTokens: 8000,
  };
}
