import { TeamEmblem } from "@/features/landing/components/team-emblem";
import { Lock, MapPin, UsersRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/shared/action-button";
import { Button } from "@/components/ui/button";
import { Badge, Card, Skeleton } from "@/components/ui/display";
import { InviteLink } from "@/features/groups/components/group-forms";
import { MemberList } from "@/features/groups/components/member-list";
import { joinGroupAction, leaveGroupAction, regenerateInviteAction } from "@/features/groups/server/actions";
import { getGroupBySlug } from "@/features/groups/server/queries";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import { pluralize } from "@/lib/utils";

export default function GroupPage({ params }: PageProps<"/groups/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem]" />}>
      <GroupView slug={params.then((p) => p.slug)} />
    </Suspense>
  );
}

async function GroupView({ slug }: { slug: Promise<string> }) {
  const db = await getDb();
  const group = await getGroupBySlug(db, await slug);
  if (!group) notFound();
  const viewer = await getCurrentUser();
  const role = group.members.find((m) => m.userId === viewer?.id)?.role ?? null;
  const canManage = role === "owner" || role === "organizer";

  return (
    <div className="flex flex-col gap-8">
      <header className="relative overflow-hidden border-b border-ink pb-10">
        <p className="label-caps flex items-center gap-3 text-teal-600"><TeamEmblem name={group.name} size={36} /> Group</p>
        <h1 className="chapter-word mt-4 text-[clamp(2.6rem,7vw,6rem)]">{group.name}</h1>
        {group.description && <p className="mt-4 max-w-2xl text-ink-soft">{group.description}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <UsersRound className="size-4" aria-hidden /> {pluralize(group.members.length, "member")}
          </span>
          {group.spotName && (
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden /> {group.spotName}, {group.spotCity}
            </span>
          )}
          {group.visibility === "private" && (
            <Badge tone="outline">
              <Lock aria-hidden /> Invite only
            </Badge>
          )}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {!viewer && (
            <Button asChild>
              <Link href={`/sign-in?next=/groups/${group.slug}`}>Sign in to join</Link>
            </Button>
          )}
          {viewer && !role && group.visibility === "public" && (
            <ActionButton action={joinGroupAction.bind(null, { groupId: group.id })} successMessage={`Welcome to ${group.name}!`}>
              Join group
            </ActionButton>
          )}
          {viewer && !role && group.visibility === "private" && (
            <p className="text-sm text-muted">This group is invite-only. Ask an organizer for the invite link.</p>
          )}
          {role && role !== "owner" && (
            <ActionButton
              variant="secondary"
              action={leaveGroupAction.bind(null, { groupId: group.id })}
              confirmMessage={`Leave ${group.name}?`}
              successMessage="You left the group."
            >
              Leave group
            </ActionButton>
          )}
          {canManage && (
            <Button asChild variant="outline">
              <Link href={`/campaigns/new?group=${group.id}`}>Plan a campaign</Link>
            </Button>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="members-heading">
          <h2 id="members-heading" className="mb-4 font-display text-2xl">
            Members
          </h2>
          <MemberList groupId={group.id} members={group.members} viewerId={viewer?.id ?? null} viewerRole={role} />
        </section>
        {canManage && (
          <aside className="flex flex-col gap-4">
            <Card>
              <h2 className="font-display text-lg">Invite members</h2>
              <p className="mt-1 mb-3 text-xs text-muted">Anyone with this link can join the group.</p>
              <InviteLink code={group.inviteCode} />
              <ActionButton
                className="mt-3"
                size="sm"
                variant="ghost"
                action={regenerateInviteAction.bind(null, { groupId: group.id })}
                confirmMessage="Generate a new link? The current one will stop working."
                successMessage="New invite link generated."
              >
                Regenerate link
              </ActionButton>
            </Card>
          </aside>
        )}
      </div>
    </div>
  );
}
