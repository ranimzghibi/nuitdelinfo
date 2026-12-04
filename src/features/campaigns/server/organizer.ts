import { and, eq } from "drizzle-orm";
import { notify, recordEvent, rejectEvent, validateEvent } from "@/features/gamification/server/service";
import { requireGroupRole } from "@/features/groups/server/service";
import { campaignParticipants, campaignUpdates } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { hasStarted } from "../domain/rules";
import { impactTags, UPDATE_KIND_LABEL, type UpdateKind } from "../domain/types";
import { findCampaign } from "./service";

/**
 * Organizer marks attendance after the start. This is the "second person"
 * that validates a participant's attendance points; nobody marks themselves.
 */
export async function markAttendance(
  db: DbOrTx,
  actorId: string,
  input: { campaignId: string; userId: string; attended: boolean },
  now = new Date(),
) {
  const campaign = await findCampaign(db, input.campaignId);
  await requireGroupRole(db, campaign.groupId, actorId);
  if (input.userId === actorId) throw new ForbiddenError("Another organizer must confirm your own attendance.");
  if (!hasStarted(campaign, now)) throw new ConflictError("Attendance opens when the campaign starts.");

  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(campaignParticipants)
      .set({ status: input.attended ? "attended" : "no_show", attendanceMarkedBy: actorId })
      .where(and(eq(campaignParticipants.campaignId, campaign.id), eq(campaignParticipants.userId, input.userId)))
      .returning({ userId: campaignParticipants.userId });
    if (!row) throw new NotFoundError("Participant");

    const key = { userId: input.userId, source: "campaign_attendance" as const, refId: campaign.id };
    if (input.attended) {
      await recordEvent(tx, {
        ...key,
        groupId: campaign.groupId,
        meta: { campaignType: campaign.type, tags: impactTags(campaign.type) },
      });
      await validateEvent(tx, key);
    } else {
      await rejectEvent(tx, key);
    }
  });
}

export async function removeParticipant(db: DbOrTx, actorId: string, input: { campaignId: string; userId: string }) {
  const campaign = await findCampaign(db, input.campaignId);
  await requireGroupRole(db, campaign.groupId, actorId);
  await db
    .delete(campaignParticipants)
    .where(and(eq(campaignParticipants.campaignId, campaign.id), eq(campaignParticipants.userId, input.userId)));
}

export async function postUpdate(
  db: DbOrTx,
  actorId: string,
  input: { campaignId: string; kind: UpdateKind; body: string; image?: string },
) {
  const campaign = await findCampaign(db, input.campaignId);
  await requireGroupRole(db, campaign.groupId, actorId);
  return db.transaction(async (tx) => {
    const [update] = await tx
      .insert(campaignUpdates)
      .values({ campaignId: campaign.id, authorId: actorId, kind: input.kind, body: input.body, image: input.image })
      .returning({ id: campaignUpdates.id });
    const participants = await tx
      .select({ userId: campaignParticipants.userId })
      .from(campaignParticipants)
      .where(eq(campaignParticipants.campaignId, campaign.id));
    for (const p of participants) {
      if (p.userId === actorId) continue;
      await notify(tx, p.userId, {
        kind: "campaign_update",
        title: `${UPDATE_KIND_LABEL[input.kind]} · ${campaign.title}`,
        body: input.body.slice(0, 140),
        href: `/campaigns/${campaign.id}`,
      });
    }
    return update;
  });
}
