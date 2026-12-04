import { Crown, Megaphone } from "lucide-react";
import { Badge } from "@/components/ui/display";
import type { GroupRole } from "../schema";

export function RoleBadge({ role }: { role: GroupRole }) {
  if (role === "owner")
    return (
      <Badge tone="sun">
        <Crown aria-hidden /> Group Owner
      </Badge>
    );
  if (role === "organizer")
    return (
      <Badge tone="aqua">
        <Megaphone aria-hidden /> Organizer
      </Badge>
    );
  return <Badge tone="outline">Member</Badge>;
}
