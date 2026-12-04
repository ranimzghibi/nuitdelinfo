import { and, eq, sql } from "drizzle-orm";
import { recordActivity } from "@/features/gamification/server/activity";
import { requireGroupRole } from "@/features/groups/server/service";
import { campaignParticipants, campaigns, campaignUpdates } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { isJoinable } from "../domain/rules";
import { CAMPAIGN_TYPE_META } from "../domain/types";
import type { CreateCampaignInput } from "../schema";

export async function findCampaign(db: DbOrTx, campaignId: string, opts: { forUpdate?: boolean } = {}) {
  const query = db.select().from(campaigns).where(eq(campaigns.id, campaignId));
  const [row] = opts.forUpdate ? await query.for("update") : await query;
  if (!row) throw new NotFoundError("Campaign");
  return row;
}

export async function createCampaign(db: DbOrTx, userId: string, input: CreateCampaignInput, now = new Date()) {
  await requireGroupRole(db, input.groupId, userId);
  if (input.startsAt.getTime() <= now.getTime()) {
    throw new ValidationError("Choose a date in the future.", { startsAt: ["Choose a date in the future."] });
  }
  const physical = CAMPAIGN_TYPE_META[input.type].physical;
  if (physical && !input.safetyAck) {
    throw new ValidationError("Confirm the safety framework before publishing.", {
      safetyAck: ["Required for physical actions."],
    });
  }
  return db.transaction(async (tx) => {
    const [campaign] = await tx
      .insert(campaigns)
      .values({
        groupId: input.groupId,
        createdBy: userId,
        title: input.title,
        description: input.description,
        objective: input.objective,
        type: input.type,
        spotId: input.spotId,
        startsAt: input.startsAt,
        durationMinutes: input.durationMinutes,
        maxParticipants: input.maxParticipants,
        goalTarget: input.goalTarget,
        goalUnit: input.goalUnit,
        coverImage: input.coverImage,
        safetyAckAt: physical ? now : null,
      })
      .returning({ id: campaigns.id });
    await tx.insert(campaignUpdates).values({
      campaignId: campaign.id,
      authorId: userId,
      kind: "launch",
      body: `${input.title} is live! ${input.objective}`,
    });
    return campaign;
  });
}

export async function countRegistered(db: DbOrTx, campaignId: string): Promise<number> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(campaignParticipants)
    .where(eq(campaignParticipants.campaignId, campaignId));
  return count;
}

/** Capacity is checked under a row lock so two last-seat joins cannot both succeed. */
export async function joinCampaign(db: DbOrTx, userId: string, campaignId: string, now = new Date()) {
  return db.transaction(async (tx) => {
    const campaign = await findCampaign(tx, campaignId, { forUpdate: true });
    if (!isJoinable(campaign, now)) throw new ConflictError("Registrations for this campaign are closed.");
    const [existing] = await tx
      .select({ userId: campaignParticipants.userId })
      .from(campaignParticipants)
      .where(and(eq(campaignParticipants.campaignId, campaignId), eq(campaignParticipants.userId, userId)));
    if (existing) return campaign;
    if ((await countRegistered(tx, campaignId)) >= campaign.maxParticipants) {
      throw new ConflictError("This campaign is full.");
    }
    await tx.insert(campaignParticipants).values({ campaignId, userId });
    await recordActivity(tx, userId, "campaign.joined");
    return campaign;
  });
}

export async function leaveCampaign(db: DbOrTx, userId: string, campaignId: string, now = new Date()) {
  const campaign = await findCampaign(db, campaignId);
  if (!isJoinable(campaign, now)) throw new ConflictError("You can no longer leave a campaign that has started.");
  await db
    .delete(campaignParticipants)
    .where(and(eq(campaignParticipants.campaignId, campaignId), eq(campaignParticipants.userId, userId)));
  return campaign;
}
