import { Crown, Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionButton } from "@/components/shared/action-button";
import { Badge, Card, Progress, Skeleton } from "@/components/ui/display";
import { phaseOf, TEMPLATE_META } from "@/features/challenges/domain/templates";
import { joinOpenChallengeAction, respondChallengeAction } from "@/features/challenges/server/actions";
import { getChallengeDetail } from "@/features/challenges/server/queries";
import { computeStandings, finalizeIfEnded } from "@/features/challenges/server/service";
import { groupsForUser } from "@/features/groups/server/queries";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db/client";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Challenge" };

export default function ChallengePage({ params }: PageProps<"/challenges/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[34rem]" />}>
      <Challenge id={params.then((p) => p.id)} />
    </Suspense>
  );
}

async function Challenge({ id }: { id: Promise<string> }) {
  const challengeId = await id;
  if (!z.uuid().safeParse(challengeId).success) notFound();
  const db = await getDb();
  const now = new Date();
  await finalizeIfEnded(db, challengeId, now);
  const c = await getChallengeDetail(db, challengeId);
  if (!c) notFound();
  const phase = phaseOf(c, now);
  const live = c.results ?? (await computeStandings(db, c, now));
  const meta = TEMPLATE_META[c.template];
  const viewer = await getCurrentUser();
  const managed = viewer ? (await groupsForUser(db, viewer.id)).filter((g) => g.role !== "member") : [];
  const invitations = c.participants.filter((p) => p.status === "invited" && managed.some((g) => g.id === p.groupId));
  const joinable = c.openToCommunity && phase !== "finished" ? managed.filter((g) => !c.participants.some((p) => p.groupId === g.id)) : [];
  const unit = c.template === "community_impact" ? "%" : "";

  return (
    <div className="flex flex-col gap-8">
      <header className="rounded-sm border border-line bg-gradient-to-br from-gold-300 via-paper to-paper p-6 sm:p-10">
        <div className="mb-3 flex flex-wrap gap-2">
          <Badge tone={phase === "active" ? "aqua" : "outline"}>{phase === "active" ? "Live" : phase === "upcoming" ? "Upcoming" : "Finished"}</Badge>
          {c.openToCommunity && <Badge tone="sun">Open to the community</Badge>}
          {c.isDemo && <Badge tone="outline">Demo data</Badge>}
        </div>
        <h1 className="font-display text-4xl sm:text-5xl">{c.title}</h1>
        <p className="mt-3 text-lg text-ink">{meta.question}</p>
        {c.description && <p className="mt-2 max-w-2xl text-muted">{c.description}</p>}
        <p className="mt-4 text-sm text-muted">
          Hosted by {c.hostName} · {formatDate(c.startsAt)} → {formatDate(c.endsAt)} · Goal: {c.goalTarget} {meta.unit}
        </p>
      </header>

      {invitations.map((inv) => (
        <Card key={inv.groupId} className="flex flex-wrap items-center gap-4 border-gold-600/40">
          <p className="flex-1 text-sm">
            <strong>{inv.name}</strong> has been challenged by {c.hostName}. Do you accept?
          </p>
          <ActionButton action={respondChallengeAction.bind(null, { challengeId: c.id, groupId: inv.groupId, accept: true })} successMessage="Challenge accepted — good luck!">
            Accept challenge
          </ActionButton>
          <ActionButton variant="ghost" action={respondChallengeAction.bind(null, { challengeId: c.id, groupId: inv.groupId, accept: false })} successMessage="Challenge declined.">
            Decline
          </ActionButton>
        </Card>
      ))}
      {joinable.map((g) => (
        <Card key={g.id} className="flex flex-wrap items-center gap-4">
          <p className="flex-1 text-sm">This challenge is open. Enter {g.name}?</p>
          <ActionButton action={joinOpenChallengeAction.bind(null, { challengeId: c.id, groupId: g.id })} successMessage={`${g.name} joined the challenge!`}>
            Join with {g.name}
          </ActionButton>
        </Card>
      ))}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="board-heading">
          <h2 id="board-heading" className="mb-1 font-display text-2xl">
            {c.results ? "Final ranking" : "Live leaderboard"}
          </h2>
          <p className="mb-4 text-sm text-muted">{meta.rule}</p>
          {live.standings.length === 0 ? (
            <p className="text-sm text-muted">Waiting for groups to accept.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {live.standings.map((s) => (
                <li key={s.groupId}>
                  <Card className="flex flex-col gap-3 p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-full bg-paper font-display text-lg text-teal-600">
                        {s.rank === 1 && phase === "finished" ? <Crown className="size-5 text-gold-600" aria-label="Winner" /> : s.rank}
                      </span>
                      <span className="flex-1 font-medium">{s.name}</span>
                      <span className="font-display text-2xl tabular-nums">
                        {s.score}
                        {unit}
                      </span>
                    </div>
                    <Progress value={s.score} max={c.template === "community_impact" ? 100 : c.goalTarget} label={`${s.name} progress toward the goal`} />
                  </Card>
                </li>
              ))}
            </ol>
          )}
          {c.participants.some((p) => p.status === "invited") && (
            <p className="mt-3 text-xs text-muted">Pending invitation: {c.participants.filter((p) => p.status === "invited").map((p) => p.name).join(", ")}</p>
          )}
        </section>
        <Card className="flex flex-col gap-3 self-start">
          <h2 className="flex items-center gap-2 font-display text-lg">
            <Sparkles className="size-5 text-teal-600" aria-hidden /> Collective impact
          </h2>
          <p className="text-xs text-muted">Every group&apos;s verified actions combined — the ocean wins either way.</p>
          <dl className="grid grid-cols-2 gap-3">
            {[
              ["Cleanup attendances", live.collective.attendedCleanups],
              ["Awareness actions", live.collective.verifiedAwarenessActions],
              ["Spots documented", live.collective.documentedSpots],
              ["Goals assessed", live.collective.campaignsAssessed],
            ].map(([label, value]) => (
              <div key={label as string} className="flex flex-col rounded-sm bg-paper p-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="order-first font-display text-2xl text-teal-600 tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {c.results && <p className="text-xs text-muted">Results frozen on {formatDate(c.results.finalizedAt)}.</p>}
          <Link href="/challenges" className="text-sm text-teal-600 hover:underline">
            All challenges →
          </Link>
        </Card>
      </div>
    </div>
  );
}
