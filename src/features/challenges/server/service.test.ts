import { beforeAll, describe, expect, it } from "vitest";
import { joinCampaign, createCampaign } from "@/features/campaigns/server/service";
import { markAttendance } from "@/features/campaigns/server/organizer";
import { createGroup, joinPublicGroup } from "@/features/groups/server/service";
import { registerUser } from "@/features/identity/server/service";
import { spots } from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import { ConflictError, ForbiddenError } from "@/lib/errors";
import { createTestDb } from "@/test/db";
import { createChallengeSchema } from "../schema";
import { computeStandings, createChallenge, finalizeIfEnded, findChallenge, joinOpenChallenge, respondToChallenge } from "./service";

const T0 = new Date("2026-12-01T08:00:00Z");
const day = (n: number) => new Date(T0.getTime() + n * 86_400_000);

describe("challenges", () => {
  let db: Db;
  let lina: string, sami: string, amira: string, marc: string;
  let hammamet: string, sousse: string, basque: string, spotId: string, challengeId: string;

  beforeAll(async () => {
    db = await createTestDb();
    const reg = async (n: string) => (await registerUser(db, { displayName: n, email: `${n}@c.test`, password: "password-123" })).id;
    [lina, sami, amira, marc] = await Promise.all(["lina", "sami", "amira", "marc"].map(reg));
    hammamet = (await createGroup(db, lina, { name: "Hammamet", description: "", visibility: "public" })).id;
    sousse = (await createGroup(db, sami, { name: "Sousse", description: "", visibility: "public" })).id;
    basque = (await createGroup(db, marc, { name: "Basque", description: "", visibility: "public" })).id;
    await joinPublicGroup(db, amira, hammamet);
    [{ id: spotId }] = await db.insert(spots).values({ name: "Yasmine", city: "Hammamet", country: "TN", lat: 36, lng: 10 }).returning({ id: spots.id });
  });

  it("requires an opponent or an open challenge, and only organizers launch", async () => {
    expect(createChallengeSchema.safeParse({ hostGroupId: hammamet, template: "beach_guardians", title: "Guardians", startsAt: day(0), endsAt: day(7), goalTarget: 5 }).success).toBe(false);
    const input = createChallengeSchema.parse({ hostGroupId: hammamet, template: "beach_guardians", title: "Guardians", opponentGroupId: sousse, startsAt: day(0), endsAt: day(7), goalTarget: 5 });
    await expect(createChallenge(db, amira, input, T0)).rejects.toBeInstanceOf(ForbiddenError);
    ({ id: challengeId } = await createChallenge(db, lina, input, T0));
  });

  it("lets the invited group accept once, and refuses joining an invite-only challenge", async () => {
    await expect(joinOpenChallenge(db, marc, { challengeId, groupId: basque }, T0)).rejects.toBeInstanceOf(ForbiddenError);
    await respondToChallenge(db, sami, { challengeId, groupId: sousse, accept: true }, T0);
    await expect(respondToChallenge(db, sami, { challengeId, groupId: sousse, accept: true }, T0)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("scores only organizer-verified attendance at cleanups inside the period", async () => {
    const campaign = await createCampaign(
      db,
      lina,
      { groupId: hammamet, type: "beach_cleanup", title: "Cleanup", description: "A cleanup on the north beach for the challenge.", objective: "Clean the north beach.", spotId, startsAt: day(2), durationMinutes: 120, maxParticipants: 10, goalTarget: 10, goalUnit: "participants", coverImage: "preset:waves", safetyAck: true },
      T0,
    );
    await joinCampaign(db, amira, campaign.id, day(1));
    let { standings } = await computeStandings(db, await findChallenge(db, challengeId), day(3));
    expect(standings.find((s) => s.groupId === hammamet)?.score).toBe(0); // registered ≠ attended

    await markAttendance(db, lina, { campaignId: campaign.id, userId: amira, attended: true }, day(2.2));
    ({ standings } = await computeStandings(db, await findChallenge(db, challengeId), day(3)));
    expect(standings[0]).toMatchObject({ groupId: hammamet, score: 1, rank: 1 });
  });

  it("freezes results after the end date and refuses late responses", async () => {
    expect(await finalizeIfEnded(db, challengeId, day(5))).toBeNull();
    const frozen = await finalizeIfEnded(db, challengeId, day(8));
    expect(frozen?.standings.map((s) => s.score)).toEqual([1, 0]);
    expect(frozen?.collective.attendedCleanups).toBe(1);
    expect((await finalizeIfEnded(db, challengeId, day(30)))?.finalizedAt).toBe(frozen?.finalizedAt);
    await expect(respondToChallenge(db, sami, { challengeId, groupId: sousse, accept: false }, day(9))).rejects.toBeInstanceOf(ConflictError);
  });
});
