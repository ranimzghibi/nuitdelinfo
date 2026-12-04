import "server-only";
import { env } from "@/config/env";
import { getDb } from "@/lib/db/client";
import { ClaudeProvider } from "./claude";
import type { AiProvider } from "./provider";
import { aiLimiter, runAiTask, type AiResult, type AiTask } from "./run";

let provider: AiProvider | null | undefined;

/** The configured provider, or null when no key is set (the app then runs rules-only). */
export function getAiProvider(): AiProvider | null {
  if (provider === undefined) {
    const config = env();
    provider = config.ANTHROPIC_API_KEY ? new ClaudeProvider(config.AI_MODEL, config.AI_TIMEOUT_MS) : null;
  }
  return provider;
}

export function aiEnabled(): boolean {
  return getAiProvider() !== null;
}

/** App-level entry point: wires the DB, provider, limiter and timeout. */
export async function runAi<I, O>(task: AiTask<I, O>): Promise<AiResult<O>> {
  return runAiTask(task, { db: await getDb(), provider: getAiProvider(), limiter: aiLimiter, timeoutMs: env().AI_TIMEOUT_MS });
}

export type { AiResult, Engine } from "./run";
