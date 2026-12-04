import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AiInvalidOutputError, AiRefusalError, type AiProvider, type GenerateRequest, type GenerateResult } from "./provider";

/**
 * Claude adapter (official SDK, server-side only).
 * - Structured outputs via `beta.messages.parse` + Zod.
 * - Server-side refusal fallbacks enabled ("default" routing).
 * - Low effort: these are short, well-specified generations.
 */
export class ClaudeProvider implements AiProvider {
  readonly name = "anthropic";
  private readonly client: Anthropic;

  constructor(
    private readonly model: string,
    timeoutMs: number,
  ) {
    // Credentials come from the environment (ANTHROPIC_API_KEY); never hard-coded.
    this.client = new Anthropic({ timeout: timeoutMs, maxRetries: 1 });
  }

  async generate<T>(request: GenerateRequest<T>): Promise<GenerateResult<T>> {
    const response = await this.client.beta.messages.parse({
      model: this.model,
      max_tokens: request.maxTokens ?? 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(request.schema) },
      system: request.system,
      messages: [{ role: "user", content: request.prompt }],
    });
    if (response.stop_reason === "refusal") {
      throw new AiRefusalError(response.stop_details?.category ?? null);
    }
    if (response.parsed_output === null || response.parsed_output === undefined) {
      throw new AiInvalidOutputError();
    }
    return { data: response.parsed_output as T, model: response.model };
  }
}
