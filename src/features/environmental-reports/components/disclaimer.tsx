import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { OBSERVATION_DISCLAIMER } from "../domain";

export function ObservationDisclaimer({ className }: { className?: string }) {
  return (
    <p className={cn("flex gap-2 rounded-sm border border-line bg-paper px-4 py-3 text-xs text-muted", className)}>
      <Info className="size-4 shrink-0 text-teal-600" aria-hidden />
      {OBSERVATION_DISCLAIMER}
    </p>
  );
}
