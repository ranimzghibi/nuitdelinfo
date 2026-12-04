import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ActionResult } from "@/lib/errors/action";

/** Form-level status line, announced to screen readers. */
export function FormMessage({ state, success }: { state: ActionResult<unknown> | null; success?: string }) {
  if (!state) return null;
  if (state.ok) {
    return success ? (
      <p role="status" className="flex items-center gap-2 text-sm text-teal-600">
        <CheckCircle2 className="size-4" aria-hidden /> {success}
      </p>
    ) : null;
  }
  return (
    <p role="alert" className="flex items-center gap-2 rounded-sm bg-coral-600/10 px-3 py-2 text-sm text-coral-600">
      <AlertCircle className="size-4 shrink-0" aria-hidden /> {state.error}
    </p>
  );
}
