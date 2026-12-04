"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { ActionResult } from "@/lib/errors/action";

/**
 * useActionState adapter for our Server Actions (single FormData/object arg).
 * Submits through onSubmit + startTransition instead of `<form action>`, because
 * React resets uncontrolled fields after an action submission — which would wipe
 * what the user typed whenever validation fails.
 */
export function useFormAction<T>(action: (input: FormData) => Promise<ActionResult<T>>) {
  const [state, dispatch, pending] = useActionState<ActionResult<T> | null, FormData>(
    (_prev, formData) => action(formData),
    null,
  );
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  };
  return [state, onSubmit, pending] as const;
}

export function fieldErrorsOf(state: ActionResult<unknown> | null): Record<string, string[] | undefined> {
  return state && !state.ok ? (state.fieldErrors ?? {}) : {};
}
