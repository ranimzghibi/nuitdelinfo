import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionButton } from "@/components/shared/action-button";
import { EmptyState, PageHeader } from "@/components/shared/page-header";
import { Badge, Card, Skeleton } from "@/components/ui/display";
import { PostUpdateForm } from "@/features/campaigns/components/organizer-forms";
import { hasStarted } from "@/features/campaigns/domain/rules";
import { markAttendanceAction, removeParticipantAction } from "@/features/campaigns/server/actions";
import { getCampaignDetail } from "@/features/campaigns/server/queries";
import { AvatarChip } from "@/features/identity/components/avatar-chip";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";

export const metadata = { title: "Manage campaign" };

export default function ManagePage({ params }: PageProps<"/campaigns/[id]/manage">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem]" />}>
      <Manage id={params.then((p) => p.id)} />
    </Suspense>
  );
}

const STATUS_TONE = { registered: "outline", attended: "aqua", no_show: "coral" } as const;
const STATUS_LABEL = { registered: "Registered", attended: "Attended", no_show: "No-show" } as const;

async function Manage({ id }: { id: Promise<string> }) {
  const campaignId = await id;
  if (!z.uuid().safeParse(campaignId).success) notFound();
  const user = await requireUser(`/campaigns/${campaignId}/manage`);
  const c = await getCampaignDetail(await getDb(), campaignId);
  if (!c) notFound();
  if (!c.organizers.some((o) => o.userId === user.id)) {
    return <EmptyState title="Organizers only" description="Only this group's owner and organizers can manage the campaign." />;
  }
  const started = hasStarted(c, new Date());

  return (
    <>
      <Link href={`/campaigns/${c.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-teal-600">
        <ArrowLeft className="size-4" aria-hidden /> Back to campaign
      </Link>
      <PageHeader eyebrow="Organizer tools" title={c.title} description="Manage registrations, confirm attendance and keep everyone informed." />
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <section aria-labelledby="participants-heading">
          <h2 id="participants-heading" className="mb-1 font-display text-2xl">
            Participants ({c.participants.length}/{c.maxParticipants})
          </h2>
          <p className="mb-4 text-sm text-muted">
            {started
              ? "Confirm who attended: it validates their engagement points. You cannot confirm your own attendance."
              : "Attendance can be confirmed once the campaign has started."}
          </p>
          {c.participants.length === 0 ? (
            <EmptyState title="No registrations yet" description="Share the campaign with your group." />
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-sm border border-line bg-paper">
              {c.participants.map((p) => (
                <li key={p.userId} className="flex flex-wrap items-center gap-3 p-4">
                  <AvatarChip avatar={p.avatar} size="sm" label="" />
                  <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                  <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Badge>
                  <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                    {started && p.userId !== user.id && p.status !== "attended" && (
                      <ActionButton size="sm" action={markAttendanceAction.bind(null, { campaignId: c.id, userId: p.userId, attended: true })} successMessage={`${p.name} marked as attended.`}>
                        Attended
                      </ActionButton>
                    )}
                    {started && p.userId !== user.id && p.status !== "no_show" && (
                      <ActionButton size="sm" variant="secondary" action={markAttendanceAction.bind(null, { campaignId: c.id, userId: p.userId, attended: false })} successMessage={`${p.name} marked as no-show.`}>
                        No-show
                      </ActionButton>
                    )}
                    {!started && (
                      <ActionButton size="sm" variant="ghost" action={removeParticipantAction.bind(null, { campaignId: c.id, userId: p.userId })} confirmMessage={`Remove ${p.name} from this campaign?`} successMessage="Participant removed.">
                        Remove
                      </ActionButton>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {started && (
            <p className="mt-4 text-sm">
              <Link href={`/campaigns/${c.id}/impact`} className="text-teal-600 underline-offset-4 hover:underline">
                Record the campaign results →
              </Link>
            </p>
          )}
        </section>
        <Card>
          <h2 className="mb-4 font-display text-xl">Post an update</h2>
          <PostUpdateForm campaignId={c.id} />
        </Card>
      </div>
    </>
  );
}
