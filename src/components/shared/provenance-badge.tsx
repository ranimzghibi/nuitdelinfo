import { BadgeCheck, Clock3, FlaskConical, Users } from "lucide-react";
import { Badge } from "@/components/ui/display";

export type Provenance = "declared" | "verified" | "demo" | "community";

/** One consistent way to say where a number comes from. */
export function ProvenanceBadge({ kind }: { kind: Provenance }) {
  switch (kind) {
    case "verified":
      return (
        <Badge tone="aqua">
          <BadgeCheck aria-hidden /> Verified by a second organizer
        </Badge>
      );
    case "declared":
      return (
        <Badge tone="sun">
          <Clock3 aria-hidden /> Declared · awaiting verification
        </Badge>
      );
    case "community":
      return (
        <Badge tone="outline">
          <Users aria-hidden /> Community observation
        </Badge>
      );
    case "demo":
      return (
        <Badge tone="outline">
          <FlaskConical aria-hidden /> Demo data (fictional)
        </Badge>
      );
  }
}
