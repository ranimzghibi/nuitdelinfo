"use client";

import { LifeBuoy } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Shared body for `error.tsx` boundaries: friendly message + retry. */
export function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[route-error]", error.digest ?? error.message);
  }, [error]);

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <LifeBuoy className="size-10 text-coral-600" aria-hidden />
      <h2 className="font-display text-2xl">A wave knocked this page over</h2>
      <p className="text-sm text-muted">
        Something went wrong while loading. Your data is safe — try again in a moment.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
