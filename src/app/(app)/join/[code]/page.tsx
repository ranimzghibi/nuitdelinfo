import { eq } from "drizzle-orm";
import { UsersRound } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/shared/action-button";
import { Card, Skeleton } from "@/components/ui/display";
import { joinByInviteAction } from "@/features/groups/server/actions";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import { groups } from "@/lib/db/schema";

export const metadata = { title: "Join a group" };

/** Invitation landing: joining is an explicit POST (no state change on GET). */
export default function JoinPage({ params }: PageProps<"/join/[code]">) {
  return (
    <div className="mx-auto max-w-md py-12">
      <Suspense fallback={<Skeleton className="h-56" />}>
        <JoinCard code={params.then((p) => p.code)} />
      </Suspense>
    </div>
  );
}

async function JoinCard({ code: codePromise }: { code: Promise<string> }) {
  const code = (await codePromise).toUpperCase();
  await requireUser(`/join/${code}`);
  const [group] = await (await getDb())
    .select({ name: groups.name, description: groups.description })
    .from(groups)
    .where(eq(groups.inviteCode, code));
  if (!group) notFound();
  return (
    <Card className="flex flex-col items-center gap-4 text-center">
      <UsersRound className="size-10 text-teal-600" aria-hidden />
      <h1 className="font-display text-3xl">Join {group.name}?</h1>
      {group.description && <p className="text-sm text-muted">{group.description}</p>}
      <ActionButton action={joinByInviteAction.bind(null, { code })} size="lg">
        Accept invitation
      </ActionButton>
    </Card>
  );
}
