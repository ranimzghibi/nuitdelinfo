import { inArray } from "drizzle-orm";
import { declareImpact, verifyImpact } from "@/features/campaigns/server/impact";
import { markAttendance, postUpdate } from "@/features/campaigns/server/organizer";
import { createCampaign, joinCampaign } from "@/features/campaigns/server/service";
import type { CreateCampaignInput } from "@/features/campaigns/schema";
import { campaignImpactReports, campaigns } from "../schema";
import type { SeedContext } from "./index";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/**
 * Fictional campaigns covering every state of the lifecycle. Past campaigns are
 * created "in the past" by running the real services with an earlier clock.
 * Every row is flagged is_demo and badged "Demo data" in the UI.
 */
export async function seedCampaigns({ db, now, userIds: u, spotIds: s, groupIds: g }: SeedContext): Promise<void> {
  const hammamet = g["hammamet-ocean-guardians"];
  const basque = g["basque-coast-riders"];
  const sousse = g["sousse-blue-wave"];
  const at = (offsetMs: number) => new Date(now.getTime() + offsetMs);
  const base = (over: Partial<CreateCampaignInput> & Pick<CreateCampaignInput, "groupId" | "title" | "type" | "spotId" | "startsAt">): CreateCampaignInput => ({
    description: "",
    objective: "",
    durationMinutes: 120,
    maxParticipants: 20,
    goalTarget: 20,
    goalUnit: "participants",
    coverImage: "preset:waves",
    safetyAck: true,
    ...over,
  });
  const ids: string[] = [];
  const create = async (input: CreateCampaignInput, createdAt: Date, by: string) => {
    const { id } = await createCampaign(db, by, input, createdAt);
    ids.push(id);
    return id;
  };

  // 1. Completed and verified (past): the reference impact report.
  const winter = await create(
    base({
      groupId: hammamet,
      type: "beach_cleanup",
      title: "Winter Swell Cleanup",
      description: "After the winter storms, we cleaned the high-tide line of Yasmine Hammamet beach in teams of four.",
      objective: "Collect and sort the litter left by the storms along 800 m of beach.",
      spotId: s.hammamet,
      startsAt: at(-12 * DAY),
      coverImage: "preset:sunrise",
      goalTarget: 12,
      goalUnit: "bags",
    }),
    at(-20 * DAY),
    u.lina,
  );
  for (const who of [u.youssef, u.amira]) await joinCampaign(db, who, winter, at(-15 * DAY));
  await markAttendance(db, u.lina, { campaignId: winter, userId: u.youssef, attended: true }, at(-12 * DAY + 3 * HOUR));
  await markAttendance(db, u.youssef, { campaignId: winter, userId: u.amira, attended: true }, at(-12 * DAY + 3 * HOUR));
  await declareImpact(
    db,
    u.youssef,
    {
      campaignId: winter,
      participantsPresent: 14,
      bagsCollected: 14,
      estimatedKg: 38,
      peopleReached: undefined,
      wasteCategories: ["plastic", "cigarette_butts", "fishing_gear", "glass"],
      comment: "Mostly bottle caps, cigarette butts and pieces of fishing net. Two gas canisters were reported to the municipality, not collected.",
    },
    at(-12 * DAY + 4 * HOUR),
  );
  await verifyImpact(db, u.lina, winter, at(-11 * DAY));

  // 2. Declared, awaiting verification (past).
  const boujaafar = await create(
    base({
      groupId: sousse,
      type: "beach_cleanup",
      title: "Boujaafar Morning Cleanup",
      description: "Early cleanup before the beach fills up, focused on the area around the promenade stairs.",
      objective: "Remove plastic and cigarette butts from the promenade end of Boujaafar beach.",
      spotId: s.sousse,
      startsAt: at(-3 * DAY),
      coverImage: "preset:reef",
      goalTarget: 8,
      goalUnit: "bags",
    }),
    at(-9 * DAY),
    u.sami,
  );
  await joinCampaign(db, u.amira, boujaafar, at(-5 * DAY));
  await declareImpact(
    db,
    u.sami,
    { campaignId: boujaafar, participantsPresent: 9, bagsCollected: 6, estimatedKg: 15, wasteCategories: ["plastic", "cigarette_butts"], comment: "Declared right after the action." },
    at(-3 * DAY + 3 * HOUR),
  );

  // 3. Just happened, results not recorded yet: used live in the jury demo (scene 5).
  const sunrise = await create(
    base({
      groupId: hammamet,
      type: "beach_cleanup",
      title: "Sunrise Cleanup at Yasmine",
      description: "A short sunrise cleanup before work. Gloves and bags provided at the lifeguard tower.",
      objective: "Clear the northern stretch of Yasmine beach before the weekend crowds.",
      spotId: s.hammamet,
      startsAt: at(-20 * HOUR),
      coverImage: "preset:dunes",
      goalTarget: 10,
      goalUnit: "bags",
    }),
    at(-6 * DAY),
    u.lina,
  );
  for (const who of [u.youssef, u.amira]) await joinCampaign(db, who, sunrise, at(-2 * DAY));
  await postUpdate(db, u.lina, { campaignId: sunrise, kind: "preparation", body: "Meeting point: lifeguard tower n°3 at 6:45. Bring water and a hat!" });

  // 4. Upcoming campaigns.
  const oneBeach = await create(
    base({
      groupId: basque,
      type: "community_surf_day",
      title: "One Beach, One Mission",
      description: "Morning surf session followed by one hour of litter picking along the Côte des Basques.",
      objective: "Pair a community surf session with a litter survey of the beach.",
      spotId: s.biarritz,
      startsAt: at(3 * DAY),
      durationMinutes: 240,
      maxParticipants: 30,
      goalTarget: 30,
      coverImage: "preset:waves",
    }),
    at(-2 * DAY),
    u.marc,
  );
  await joinCampaign(db, u.ines, oneBeach, at(-DAY));
  await create(
    base({
      groupId: hammamet,
      type: "waste_reduction",
      title: "Plastic-Free Weekend",
      description: "For one weekend, members commit to avoiding single-use plastic at the beach and share their tips.",
      objective: "Reduce single-use plastic brought to the beach by members and their families.",
      spotId: s.hammamet,
      startsAt: at(5 * DAY),
      durationMinutes: 1440,
      maxParticipants: 60,
      goalTarget: 40,
      goalUnit: "actions",
      coverImage: "preset:reef",
      safetyAck: undefined,
    }),
    at(-DAY),
    u.youssef,
  );
  await create(
    base({
      groupId: basque,
      type: "awareness",
      title: "Ocean Awareness Day",
      description: "A stand on the promenade explaining where beach litter comes from and how to avoid it.",
      objective: "Talk with beach-goers about litter sources and the reflexes that prevent it.",
      spotId: s.anglet,
      startsAt: at(9 * DAY),
      durationMinutes: 300,
      maxParticipants: 12,
      goalTarget: 300,
      goalUnit: "people_reached",
      coverImage: "preset:night",
      safetyAck: undefined,
    }),
    at(-DAY),
    u.ines,
  );

  await db.update(campaigns).set({ isDemo: true }).where(inArray(campaigns.id, ids));
  await db.update(campaignImpactReports).set({ isDemo: true }).where(inArray(campaignImpactReports.campaignId, ids));
}
