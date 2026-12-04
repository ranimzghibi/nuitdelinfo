import { eq } from "drizzle-orm";
import { notify, recordEvent } from "@/features/gamification/server/service";
import { requireGroupRole } from "@/features/groups/server/service";
import { campaignImpactReports, campaigns, campaignUpdates } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { hasStarted } from "../domain/rules";
import { impactTags } from "../domain/types";
import type { DeclareImpactInput } from "../schema";
import { findCampaign } from "./service";

/** An organizer declares results after the action. Declared values earn no points. */
export async function declareImpact(db: DbOrTx, actorId: string, input: DeclareImpactInput, now = new Date()) {
  const campaign = await findCampaign(db, input.campaignId);
  await requireGroupRole(db, campaign.groupId, actorId);
  if (!hasStarted(campaign, now)) throw new ConflictError("Results can be recorded once the campaign has started.");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ status: campaignImpactReports.status })
      .from(campaignImpactReports)
      .where(eq(campaignImpactReports.campaignId, campaign.id));
    if (existing?.status === "verified") throw new ConflictError("Verified results can no longer be edited.");

    const values = {
      participantsPresent: input.participantsPresent,
      bagsCollected: input.bagsCollected ?? null,
      estimatedKg: input.estimatedKg ?? null,
      peopleReached: input.peopleReached ?? null,
      wasteCategories: input.wasteCategories,
      beforeImage: input.beforeImage ?? null,
      afterImage: input.afterImage ?? null,
      comment: input.comment,
      status: "declared" as const,
      declaredBy: actorId,
      verifiedBy: null,
      verifiedAt: null,
    };
    await tx
      .insert(campaignImpactReports)
      .values({ campaignId: campaign.id, ...values })
      .onConflictDoUpdate({ target: campaignImpactReports.campaignId, set: values });
    await tx.update(campaigns).set({ status: "completed" }).where(eq(campaigns.id, campaign.id));
  });
}

/**
 * Two-person rule: a *different* organizer (or the owner) verifies the
 * declared results. Verification credits the declaring organizer.
 */
export async function verifyImpact(db: DbOrTx, actorId: string, campaignId: string, now = new Date()) {
  const campaign = await findCampaign(db, campaignId);
  await requireGroupRole(db, campaign.groupId, actorId);
  const [report] = await db.select().from(campaignImpactReports).where(eq(campaignImpactReports.campaignId, campaignId));
  if (!report) throw new NotFoundError("Impact report");
  if (report.status === "verified") return;
  if (report.declaredBy === actorId) {
    throw new ForbiddenError("A second organizer must verify results you declared.");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(campaignImpactReports)
      .set({ status: "verified", verifiedBy: actorId, verifiedAt: now })
      .where(eq(campaignImpactReports.id, report.id));
    await tx.insert(campaignUpdates).values({
      campaignId,
      authorId: actorId,
      kind: "result",
      body: `Results verified: ${report.participantsPresent} participants took part.${report.comment ? ` ${report.comment}` : ""}`,
      image: report.afterImage,
    });
    if (report.declaredBy) {
      await recordEvent(tx, {
        userId: report.declaredBy,
        source: "campaign_organized",
        refId: campaignId,
        groupId: campaign.groupId,
        meta: { campaignType: campaign.type, tags: impactTags(campaign.type) },
      });
      await notify(tx, report.declaredBy, {
        kind: "impact_verified",
        title: `Results verified · ${campaign.title}`,
        href: `/campaigns/${campaignId}/impact`,
      });
    }
  });
}
