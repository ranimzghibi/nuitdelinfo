import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { AppError, type ErrorCode, type FieldErrors } from "./index";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: ErrorCode | "INTERNAL"; fieldErrors?: FieldErrors };

/**
 * FormData → plain object. Repeated keys become arrays; empty strings are
 * dropped so optional Zod fields stay `undefined`.
 */
export function formDataToObject(formData: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const values = formData.getAll(key).filter((v) => !(typeof v === "string" && v === ""));
    if (values.length === 0) continue;
    result[key] = key.endsWith("[]") || values.length > 1 ? values : values[0];
  }
  for (const key of Object.keys(result)) {
    if (key.endsWith("[]")) {
      result[key.slice(0, -2)] = result[key];
      delete result[key];
    }
  }
  return result;
}

export function toFieldErrors(error: z.ZodError): FieldErrors {
  return z.flattenError(error).fieldErrors as FieldErrors;
}

/** Maps thrown errors to a user-safe result; rethrows Next control flow (redirect, notFound). */
export function toActionFailure(error: unknown, scope: string): Extract<ActionResult, { ok: false }> {
  unstable_rethrow(error);
  if (error instanceof AppError) {
    return { ok: false, error: error.message, code: error.code, fieldErrors: error.fieldErrors };
  }
  console.error(`[action:${scope}] unexpected error`, error instanceof Error ? error.message : error);
  return { ok: false, error: "Something went wrong. Please try again.", code: "INTERNAL" };
}

export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const raw = input instanceof FormData ? formDataToObject(input) : input;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error);
    throw new AppError("Please check the highlighted fields.", "VALIDATION", fieldErrors);
  }
  return parsed.data;
}
