import { ActionButton } from "@/components/shared/action-button";
import { AvatarChip } from "@/features/identity/components/avatar-chip";
import type { Avatar } from "@/features/identity/schema";
import { formatDate } from "@/lib/utils";
import type { GroupRole } from "../schema";
import { setRoleAction, transferOwnershipAction } from "../server/actions";
import { RoleBadge } from "./role-badge";

type Member = { userId: string; role: GroupRole; joinedAt: Date; name: string; avatar: Avatar };

export function MemberList({
  groupId,
  members,
  viewerId,
  viewerRole,
}: {
  groupId: string;
  members: Member[];
  viewerId: string | null;
  viewerRole: GroupRole | null;
}) {
  const isOwner = viewerRole === "owner";
  return (
    <ul className="flex flex-col divide-y divide-line rounded-sm border border-line bg-paper">
      {members.map((m) => (
        <li key={m.userId} className="flex flex-wrap items-center gap-3 p-4">
          <AvatarChip avatar={m.avatar} size="sm" label="" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {m.name} {m.userId === viewerId && <span className="text-muted">(you)</span>}
            </p>
            <p className="text-xs text-muted">Joined {formatDate(m.joinedAt)}</p>
          </div>
          <RoleBadge role={m.role} />
          {isOwner && m.userId !== viewerId && m.role !== "owner" && (
            <div className="flex w-full gap-2 sm:w-auto">
              <ActionButton
                size="sm"
                variant="secondary"
                action={setRoleAction.bind(null, {
                  groupId,
                  userId: m.userId,
                  role: m.role === "organizer" ? "member" : "organizer",
                })}
                successMessage="Role updated."
              >
                {m.role === "organizer" ? "Make member" : "Make organizer"}
              </ActionButton>
              <ActionButton
                size="sm"
                variant="ghost"
                action={transferOwnershipAction.bind(null, { groupId, userId: m.userId })}
                confirmMessage={`Make ${m.name} the Group Owner? You will become an organizer.`}
                successMessage="Ownership transferred."
              >
                Transfer ownership
              </ActionButton>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
