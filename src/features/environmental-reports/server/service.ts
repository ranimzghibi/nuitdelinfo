import { and, eq, inArray } from "drizzle-orm";
import { recordActivity } from "@/features/gamification/server/activity";
import { notify, recordEvent, validateEvent } from "@/features/gamification/server/service";
import { environmentalReports, groupMembers, reportConfirmations } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { reportTags } from "../domain";
import type { ReportInput } from "../schema";

export async function createReport(db: DbOrTx, userId: string, input: ReportInput, now = new Date()) {
  if (input.observedAt.getTime() > now.getTime() + 5 * 60_000) {
    throw new ValidationError("Observations are reported after they are seen.", { observedAt: ["This time is in the future."] });
  }
  return db.transaction(async (tx) => {
    const [report] = await tx
      .insert(environmentalReports)
      .values({
        userId,
        category: input.category,
        description: input.description,
        spotId: input.spotId ?? null,
        lat: input.lat,
        lng: input.lng,
        observedAt: input.observedAt,
        photo: input.photo ?? null,
        hazardous: input.hazardous,
      })
      .returning({ id: environmentalReports.id });
    // Pending until someone else confirms it.
    await recordEvent(tx, {
      userId,
      source: "report_submitted",
      refId: report.id,
      meta: { hasPhoto: Boolean(input.photo), tags: reportTags(input.category) },
    }, now);
    await recordActivity(tx, userId, "report.created");
    return report;
  });
}

async function findReport(db: DbOrTx, reportId: string) {
  const [report] = await db.select().from(environmentalReports).where(eq(environmentalReports.id, reportId));
  if (!report) throw new NotFoundError("Observation");
  return report;
}

/** Another user saw it too. The first confirmation validates the reporter's points. */
export async function confirmReport(db: DbOrTx, userId: string, reportId: string) {
  const report = await findReport(db, reportId);
  if (report.userId === userId) throw new ForbiddenError("You cannot confirm your own observation.");
  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(reportConfirmations)
      .values({ reportId, userId })
      .onConflictDoNothing()
      .returning({ userId: reportConfirmations.userId });
    if (inserted.length === 0) return; // already confirmed by this user
    await recordEvent(tx, { userId, source: "report_confirmation", refId: reportId });
    await recordActivity(tx, userId, "report.confirmed");
    if (report.status === "unverified") {
      await tx.update(environmentalReports).set({ status: "community_confirmed" }).where(eq(environmentalReports.id, reportId));
    }
    if (report.userId) {
      await validateEvent(tx, { userId: report.userId, source: "report_submitted", refId: reportId });
      await notify(tx, report.userId, { kind: "report_confirmed", title: "Someone confirmed your observation", href: `/reports/${reportId}` });
    }
  });
}

/** Group owners/organizers act as trusted verifiers (never for their own report). */
export async function verifyReport(db: DbOrTx, userId: string, reportId: string) {
  const report = await findReport(db, reportId);
  if (report.userId === userId) throw new ForbiddenError("You cannot verify your own observation.");
  const roles = await db
    .select({ role: groupMembers.role })
    .from(groupMembers)
    .where(and(eq(groupMembers.userId, userId), inArray(groupMembers.role, ["owner", "organizer"])))
    .limit(1);
  if (roles.length === 0) throw new ForbiddenError("Only group organizers can verify observations.");
  await db.transaction(async (tx) => {
    await tx.update(environmentalReports).set({ status: "organizer_verified", verifiedBy: userId }).where(eq(environmentalReports.id, reportId));
    if (report.userId) await validateEvent(tx, { userId: report.userId, source: "report_submitted", refId: reportId });
  });
}
