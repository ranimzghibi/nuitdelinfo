import { createHash } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import type { z } from "zod";
import { aiGenerations } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { RateLimiter } from "@/lib/rate-limit";
import type { AiProvider } from "./provider";

export type Engine = "ai" | "rules";
export type AiResult<T> = { data: T; engine: Engine; note?: string };

export type AiTask<I, O> = {
  module: string;
  input: I;
  /** Rate-limit key (user id); anonymous callers share one bucket. */
  actor?: string;
  system: string;
  prompt: (input: I) => string;
  /** Wire schema for the provider's structured output. */
  schema: z.ZodType<O>;
  /** Domain checks after validation (grounding, allowed ids…). Return a reason to reject. */
  guard?: (output: O, input: I) => string | null;
  /** Deterministic result with the same shape: used when AI is off or fails. */
  fallback: (input: I) => O;
  maxTokens?: number;
};

type Deps = { db: DbOrTx; provider: AiProvider | null; limiter: RateLimiter; timeoutMs: number; log?: (entry: LogEntry) => void };
type LogEntry = { module: string; engine: Engine; outcome: string; latencyMs: number };

export const aiLimiter = new RateLimiter(30, 60 * 60_000); // 30 AI generations per actor per hour

function hashInput(module: string, input: unknown): string {
  return createHash("sha256").update(`${module}:${JSON.stringify(input)}`).digest("hex");
}

/** Structured log line: module, engine, outcome, latency — never prompts, outputs or user data. */
function defaultLog(entry: LogEntry) {
  console.info(`[ai] module=${entry.module} engine=${entry.engine} outcome=${entry.outcome} latency_ms=${entry.latencyMs}`);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("AI request timed out")), ms);
    promise.then(
      (v) => (clearTimeout(timer), resolve(v)),
      (e) => (clearTimeout(timer), reject(e)),
    );
  });
}

/**
 * Runs an AI task with: cache → availability → rate limit → timeout →
 * schema validation → domain guard → storage. Any failure returns the
 * deterministic fallback, labelled "rules", so the product never depends on AI.
 */
export async function runAiTask<I, O>(task: AiTask<I, O>, deps: Deps): Promise<AiResult<O>> {
  const log = deps.log ?? defaultLog;
  const started = Date.now();
  const inputHash = hashInput(task.module, task.input);
  const rules = (note: string, outcome: string): AiResult<O> => {
    log({ module: task.module, engine: "rules", outcome, latencyMs: Date.now() - started });
    return { data: task.fallback(task.input), engine: "rules", note };
  };

  if (!deps.provider) return rules("AI is not configured on this server — rules-based result.", "not_configured");

  const [cached] = await deps.db
    .select({ output: aiGenerations.output })
    .from(aiGenerations)
    .where(and(eq(aiGenerations.module, task.module), eq(aiGenerations.inputHash, inputHash), eq(aiGenerations.engine, "ai")))
    .orderBy(desc(aiGenerations.createdAt))
    .limit(1);
  if (cached) {
    const parsed = task.schema.safeParse(cached.output);
    if (parsed.success) {
      log({ module: task.module, engine: "ai", outcome: "cache_hit", latencyMs: Date.now() - started });
      return { data: parsed.data, engine: "ai" };
    }
  }

  if (!deps.limiter.consume(`${task.actor ?? "anonymous"}:${task.module}`)) {
    return rules("AI request limit reached — rules-based result.", "rate_limited");
  }

  try {
    const result = await withTimeout(
      deps.provider.generate({ system: task.system, prompt: task.prompt(task.input), schema: task.schema, maxTokens: task.maxTokens }),
      deps.timeoutMs,
    );
    const parsed = task.schema.safeParse(result.data);
    if (!parsed.success) return rules("AI output was invalid — rules-based result.", "invalid_output");
    const rejection = task.guard?.(parsed.data, task.input);
    if (rejection) return rules(`AI output rejected (${rejection}) — rules-based result.`, "guard_rejected");

    const latencyMs = Date.now() - started;
    await deps.db.insert(aiGenerations).values({ module: task.module, inputHash, engine: "ai", model: result.model, output: parsed.data as object, latencyMs });
    log({ module: task.module, engine: "ai", outcome: "ok", latencyMs });
    return { data: parsed.data, engine: "ai" };
  } catch (error) {
    const outcome = error instanceof Error && /timed out/.test(error.message) ? "timeout" : error instanceof Error ? error.name : "error";
    return rules("AI is unavailable right now — rules-based result.", outcome);
  }
}
