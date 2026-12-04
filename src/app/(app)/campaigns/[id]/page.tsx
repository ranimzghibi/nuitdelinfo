import { CalendarDays, Clock, ClipboardCheck, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionButton } from "@/components/shared/action-button";
import { MapView } from "@/components/shared/map/map-view";
import { EmptyState } from "@/components/shared/page-header";
import { ShareButton } from "@/components/shared/share-button";
import { Button } from "@/components/ui/button";
import { Badge, Card, Progress, Skeleton } from "@/components/ui/display";
import { CampaignHero } from "@/features/campaigns/components/campaign-hero";
import { Timeline, UpdateItem } from "@/features/campaigns/components/update-item";
import { goalProgress, hasStarted, isJoinable } from "@/features/campaigns/domain/rules";
import { CAMPAIGN_TYPE_META, GOAL_UNIT_LABEL } from "@/features/campaigns/domain/types";
import { joinCampaignAction, leaveCampaignAction } from "@/features/campaigns/server/actions";
import { getCampaignDetail } from "@/features/campaigns/server/queries";
import { AvatarChip } from "@/features/identity/components/avatar-chip";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import { formatDateTime } from "@/lib/utils";

export default function CampaignPage({ params, searchParams }: PageProps<"/campaigns/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem]" />}>
      <CampaignView id={params.then((p) => p.id)} published={searchParams.then((p) => p.published === "1")} />
    </Suspense>
  );
}

async function CampaignView({ id, published }: { id: Promise<string>; published: Promise<boolean> }) {
  const campaignId = await id;
  if (!z.uuid().safeParse(campaignId).success) notFound();
  const db = await getDb();
  const [c, viewer] = await Promise.all([getCampaignDetail(db, campaignId), getCurrentUser()]);
  if (!c) notFound();

  const now = new Date();
  const isParticipant = c.participants.some((p) => p.userId === viewer?.id);
  const isOrganizer = c.organizers.some((o) => o.userId === viewer?.id);
  const joinable = isJoinable(c, now);
  const full = c.participants.length >= c.maxParticipants;
  const attended = c.participants.filter((p) => p.status === "attended").length;
  const goal = goalProgress(c.goalUnit, c.goalTarget, { registered: c.participants.length, attended }, c.impact);
  const physical = CAMPAIGN_TYPE_META[c.type].physical;

  return (
    <div className="flex flex-col gap-8">
      {(await published) && (
        <p role="status" className="rounded-sm bg-teal-600/10 px-4 py-3 text-sm text-teal-600">
          Your campaign is live. Share it and invite your group!
        </p>
      )}
      <CampaignHero {...c} />

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="font-display text-2xl">Mission</h2>
            <p className="mt-3 whitespace-pre-line text-ink">{c.description}</p>
          </Card>

          {physical && (
            <Card className="flex gap-3 border-teal-600/20">
              <ShieldCheck className="size-6 shrink-0 text-teal-600" aria-hidden />
              <div className="text-sm text-muted">
                <p className="font-medium text-ink">Safety framework confirmed by the organizers</p>
                Supervised action, local rules respected. Never touch hazardous or unknown waste (syringes, chemicals,
                munitions): report it to the competent authorities.
              </div>
            </Card>
          )}

          <section aria-labelledby="updates-heading">
            <h2 id="updates-heading" className="mb-4 font-display text-2xl">
              Campaign updates
            </h2>
            {c.updates.length === 0 ? (
              <EmptyState title="No updates yet" />
            ) : (
              <Timeline>
                {c.updates.map((u) => (
                  <UpdateItem key={u.id} {...u} />
                ))}
              </Timeline>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4">
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="sr-only">Date</dt>
                <dd className="flex gap-3">
                  <CalendarDays className="size-4 shrink-0 text-teal-600" aria-hidden />
                  {formatDateTime(c.startsAt)}
                </dd>
              </div>
              <div>
                <dt className="sr-only">Duration</dt>
                <dd className="flex gap-3">
                  <Clock className="size-4 shrink-0 text-teal-600" aria-hidden />
                  About {Math.round(c.durationMinutes / 60 * 10) / 10} h
                </dd>
              </div>
              <div>
                <dt className="sr-only">Place</dt>
                <dd className="flex gap-3">
                  <MapPin className="size-4 shrink-0 text-teal-600" aria-hidden />
                  {c.spotName}, {c.spotCity} ({c.spotCountry})
                </dd>
              </div>
            </dl>

            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span>Participants</span>
                <span className="tabular-nums text-muted">
                  {c.participants.length} / {c.maxParticipants}
                </span>
              </div>
              <Progress value={c.participants.length} max={c.maxParticipants} label="Registered participants" />
            </div>

            <div>
              <div className="mb-2 flex justify-between gap-2 text-sm">
                <span>
                  Goal: {c.goalTarget} {GOAL_UNIT_LABEL[c.goalUnit]}
                </span>
                <span className="tabular-nums text-muted">{goal.value}</span>
              </div>
              <Progress value={goal.value} max={goal.target} label="Collective goal" />
              <p className="mt-1.5 text-xs text-muted">
                {goal.source === "none" && "Measured from the impact report after the action."}
                {goal.source === "registrations" && "Counting registrations until the action takes place."}
                {goal.source === "attendance" && "Counting attendance confirmed by organizers."}
                {goal.source === "declared" && "Declared by an organizer, awaiting verification."}
                {goal.source === "verified" && "Verified by a second organizer."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {!viewer && joinable && (
                <Button asChild>
                  <Link href={`/sign-in?next=/campaigns/${c.id}`}>Sign in to join</Link>
                </Button>
              )}
              {viewer && joinable && !isParticipant && (
                <ActionButton action={joinCampaignAction.bind(null, { campaignId: c.id })} successMessage="You're in! See you on the beach." disabled={full}>
                  {full ? "Campaign full" : "Join campaign"}
                </ActionButton>
              )}
              {viewer && joinable && isParticipant && (
                <ActionButton variant="secondary" action={leaveCampaignAction.bind(null, { campaignId: c.id })} confirmMessage="Leave this campaign?" successMessage="Registration cancelled.">
                  Leave campaign
                </ActionButton>
              )}
              {!joinable && <Badge tone="outline">Registrations closed</Badge>}
              <ShareButton title={c.title} text={c.objective} path={`/campaigns/${c.id}`} />
            </div>
            {isOrganizer && (
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/campaigns/${c.id}/manage`}>
                    <ClipboardCheck /> Manage
                  </Link>
                </Button>
                {hasStarted(c, now) && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/campaigns/${c.id}/impact`}>Record results</Link>
                  </Button>
                )}
              </div>
            )}
            {c.impact && (
              <Link href={`/campaigns/${c.id}/impact`} className="text-sm text-teal-600 underline-offset-4 hover:underline">
                View the impact report →
              </Link>
            )}
          </Card>

          <MapView className="h-56" markers={[{ id: c.spotId, lat: c.lat, lng: c.lng, label: c.spotName, detail: c.spotCity, tone: "sun" }]} center={{ lat: c.lat, lng: c.lng }} zoom={12} />

          <Card>
            <h2 className="text-sm font-semibold">Organizers</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {c.organizers.map((o) => (
                <li key={o.userId} className="flex items-center gap-2 text-sm">
                  <AvatarChip avatar={o.avatar} size="sm" label="" /> {o.name}
                  <span className="text-xs text-muted capitalize">· {o.role}</span>
                </li>
              ))}
            </ul>
            <h2 className="mt-5 text-sm font-semibold">Participants</h2>
            {c.participants.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Be the first to join.</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Registered participants">
                {c.participants.map((p) => (
                  <li key={p.userId} title={p.name}>
                    <AvatarChip avatar={p.avatar} size="sm" label={p.name} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
