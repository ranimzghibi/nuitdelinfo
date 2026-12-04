"use client";

import { useTransition, type ComponentProps } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/errors/action";

type ActionButtonProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  /** A Server Action with its input already bound. */
  action: () => Promise<ActionResult<unknown>>;
  successMessage?: string;
  pendingLabel?: string;
  confirmMessage?: string;
};

/** One-click mutation: pending state, toast feedback, server revalidation does the rest. */
export function ActionButton({
  action,
  successMessage,
  pendingLabel,
  confirmMessage,
  children,
  disabled,
  ...props
}: ActionButtonProps) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      {...props}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      onClick={() => {
        if (confirmMessage && !window.confirm(confirmMessage)) return;
        startTransition(async () => {
          const result = await action();
          if (result.ok) {
            if (successMessage) toast.success(successMessage);
          } else {
            toast.error(result.error);
          }
        });
      }}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
