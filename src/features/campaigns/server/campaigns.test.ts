import { beforeAll, describe, expect, it } from "vitest";
import { getUserProgress } from "@/features/gamification/server/queries";
import { createGroup, joinByInvite, setMemberRole } from "@/features/groups/server/service";
import { registerUser } from "@/features/identity/server/service";
import { spots } from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import { ConflictError, ForbiddenError, ValidationError } from "@/lib/errors";
import { createTestDb } from "@/test/db";
import { goalProgress } from "../domain/rules";
import type { CreateCampaignInput } from "../schema";
import { declareImpact, verifyImpact } from "./impact";
import { markAttendance } from "./organizer";
import { getCampaignDetail } from "./queries";
import { createCampaign, joinCampaign, leaveCampaign } from "./service";

const NOW = new Date("2026-12-04T09:00:00Z");
const START = new Date("2026-12-05T09:00:00Z");
const AFTER = new Date("2026-12-05T12:00:00Z");

describe("campaigns", () => {
  let db: Db;
  let owner: string, organizer: string, member: string, outsider: string;
  let groupId: string, spotId: string, campaignId: string;
  const input = (): CreateCampaignInput => ({
    groupId,
    type: "beach_cleanup",
    title: "Clean Our Beach",
    description: "Collective cleanup of the northern stretch of Hammamet beach.",
    objective: "Document and collect litter in a defined zone.",
    spotId,
    startsAt: START,
    durationMinutes: 120,
    maxParticipants: 2,
    goalTarget: 2,
    goalUnit: "participants",
    coverImage: "preset:waves",
    safetyAck: true,
  });

  beforeAll(async () => {
    db = await createTestDb();
    const reg = async (n: string) =>
      (await registerUser(db, { displayName: n, email: `${n}@ocean.test`, password: "password-123" })).id;
    [owner, organizer, member, outsider] = await Promise.all(["lina", "youssef", "amira", "sami"].map(reg));
    const group = await createGroup(db, owner, { name: "Guardians", description: "", visibility: "public" });
    groupId = group.id;
    const { getGroupBySlug } = await import("@/features/groups/server/queries");
    const code = (await getGroupBySlug(db, group.slug))!.inviteCode;
    await joinByInvite(db, organizer, code);
    await joinByInvite(db, member, code);
    await setMemberRole(db, owner, { groupId, userId: organizer, role: "organizer" });
    [{ id: spotId }] = await db
      .insert(spots)
      .values({ name: "Yasmine", city: "Hammamet", country: "Tunisia", lat: 36.3, lng: 10.5 })
      .returning({ id: spots.id });
  });

  it("only lets group organizers publish, in the future, with the safety framework", async () => {
    await expect(createCampaign(db, member, input(), NOW)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(createCampaign(db, organizer, { ...input(), startsAt: new Date("2026-01-01") }, NOW)).rejects.toBeInstanceOf(ValidationError);
    await expect(createCampaign(db, organizer, { ...input(), safetyAck: false }, NOW)).rejects.toBeInstanceOf(ValidationError);
    ({ id: campaignId } = await createCampaign(db, organizer, input(), NOW));
    const detail = await getCampaignDetail(db, campaignId);
    expect(detail?.updates[0]).toMatchObject({ kind: "launch" });
  });

  it("enforces capacity, idempotent joins and closes at the start", async () => {
    await joinCampaign(db, member, campaignId, NOW);
    await joinCampaign(db, member, campaignId, NOW);
    await joinCampaign(db, owner, campaignId, NOW);
    await expect(joinCampaign(db, outsider, campaignId, NOW)).rejects.toThrow("full");
    await leaveCampaign(db, owner, campaignId, NOW);
    await expect(joinCampaign(db, outsider, campaignId, AFTER)).rejects.toBeInstanceOf(ConflictError);
    const detail = await getCampaignDetail(db, campaignId);
    expect(detail?.participants.map((p) => p.userId)).toEqual([member]);
  });

  it("validates attendance points only via another organizer, after the start", async () => {
    await expect(markAttendance(db, organizer, { campaignId, userId: member, attended: true }, NOW)).rejects.toBeInstanceOf(ConflictError);
    await expect(markAttendance(db, member, { campaignId, userId: member, attended: true }, AFTER)).rejects.toBeInstanceOf(ForbiddenError);
    await markAttendance(db, organizer, { campaignId, userId: member, attended: true }, AFTER);
    expect((await getUserProgress(db, member)).level.points).toBe(20);
  });

  it("applies the two-person rule to impact reports", async () => {
    await expect(
      declareImpact(db, member, { campaignId, participantsPresent: 1, wasteCategories: [], comment: "" }, AFTER),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await declareImpact(
      db,
      organizer,
      { campaignId, participantsPresent: 1, bagsCollected: 6, estimatedKg: 12.5, wasteCategories: ["plastic"], comment: "Lots of bottle caps." },
      AFTER,
    );
    await expect(verifyImpact(db, organizer, campaignId, AFTER)).rejects.toBeInstanceOf(ForbiddenError);
    await verifyImpact(db, owner, campaignId, AFTER);

    const detail = await getCampaignDetail(db, campaignId);
    expect(detail?.impact).toMatchObject({ status: "verified", bagsCollected: 6 });
    expect((await getUserProgress(db, organizer)).badges.map((b) => b.code)).toContain("community_hero");
    await expect(
      declareImpact(db, organizer, { campaignId, participantsPresent: 99, wasteCategories: [], comment: "" }, AFTER),
    ).rejects.toThrow("Verified results");
  });
});

describe("goalProgress", () => {
  const counts = { registered: 12, attended: 9 };
  it("uses registrations before results and attendance after", () => {
    expect(goalProgress("participants", 20, counts, null)).toEqual({ value: 12, target: 20, source: "registrations" });
    const impact = { participantsPresent: 9, bagsCollected: 4, estimatedKg: null, peopleReached: null, status: "declared" as const };
    expect(goalProgress("participants", 20, counts, impact)).toMatchObject({ value: 9, source: "attendance" });
    expect(goalProgress("bags", 10, counts, impact)).toMatchObject({ value: 4, source: "declared" });
  });
  it("shows no progress for result goals without an impact report", () => {
    expect(goalProgress("kg", 50, counts, null)).toMatchObject({ value: 0, source: "none" });
  });
});
