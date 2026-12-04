import type { z } from "zod";

export type GenerateRequest<T> = {
  system: string;
  prompt: string;
  /** Wire schema for structured output (kept simple; domain validation happens after). */
  schema: z.ZodType<T>;
  maxTokens?: number;
};

export type GenerateResult<T> = { data: T; model: string };

/** Port for any LLM provider. The app never depends on a concrete SDK outside its adapter. */
export interface AiProvider {
  readonly name: string;
  generate<T>(request: GenerateRequest<T>): Promise<GenerateResult<T>>;
}

export class AiRefusalError extends Error {
  constructor(readonly category: string | null) {
    super("The model declined this request.");
    this.name = "AiRefusalError";
  }
}

export class AiInvalidOutputError extends Error {
  constructor(message = "The model returned an output that does not match the schema.") {
    super(message);
    this.name = "AiInvalidOutputError";
  }
}
