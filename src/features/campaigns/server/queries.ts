import { and, asc, desc, eq, gte, inArray, lt, sql, type SQL } from "drizzle-orm";
import {
  campaignImpactReports,
  campaignParticipants,
  campaigns,
  campaignUpdates,
  groupMembers,
  groups,
  profiles,
  spots,
} from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import type { UpdateKind } from "../domain/types";

const registered = sql<number>`(select count(*)::int from ${campaignParticipants} where ${campaignParticipants.campaignId} = ${campaigns.id})`;

const cardColumns = {
  id: campaigns.id,
  title: campaigns.title,
  type: campaigns.type,
  objective: campaigns.objective,
  startsAt: campaigns.startsAt,
  durationMinutes: campaigns.durationMinutes,
  maxParticipants: campaigns.maxParticipants,
  goalTarget: campaigns.goalTarget,
  goalUnit: campaigns.goalUnit,
  coverImage: campaigns.coverImage,
  status: campaigns.status,
  isDemo: campaigns.isDemo,
  registered,
  groupName: groups.name,
  groupSlug: groups.slug,
  spotName: spots.name,
  spotCity: spots.city,
  lat: spots.lat,
  lng: spots.lng,
};

export type CampaignCard = Awaited<ReturnType<typeof listCampaigns>>[number];

export async function listCampaigns(db: DbOrTx, opts: { when: "upcoming" | "past"; groupId?: string; limit?: number; now?: Date }) {
  const now = opts.now ?? new Date();
  const filters: SQL[] = [
    opts.when === "upcoming" ? gte(campaigns.startsAt, now) : lt(campaigns.startsAt, now),
    sql`${campaigns.status} <> 'cancelled'`,
  ];
  if (opts.groupId) filters.push(eq(campaigns.groupId, opts.groupId));
  return db
    .select(cardColumns)
    .from(campaigns)
    .innerJoin(groups, eq(groups.id, campaigns.groupId))
    .innerJoin(spots, eq(spots.id, campaigns.spotId))
    .where(and(...filters))
    .orderBy(opts.when === "upcoming" ? asc(campaigns.startsAt) : desc(campaigns.startsAt))
    .limit(opts.limit ?? 50);
}

export async function campaignsForUser(db: DbOrTx, userId: string) {
  return db
    .select({ ...cardColumns, participation: campaignParticipants.status })
    .from(campaignParticipants)
    .innerJoin(campaigns, eq(campaigns.id, campaignParticipants.campaignId))
    .innerJoin(groups, eq(groups.id, campaigns.groupId))
    .innerJoin(spots, eq(spots.id, campaigns.spotId))
    .where(eq(campaignParticipants.userId, userId))
    .orderBy(desc(campaigns.startsAt));
}

export async function getCampaignDetail(db: DbOrTx, campaignId: string) {
  const [campaign] = await db
    .select({
      ...cardColumns,
      description: campaigns.description,
      groupId: campaigns.groupId,
      spotId: campaigns.spotId,
      spotCountry: spots.country,
      safetyAckAt: campaigns.safetyAckAt,
      createdAt: campaigns.createdAt,
    })
    .from(campaigns)
    .innerJoin(groups, eq(groups.id, campaigns.groupId))
    .innerJoin(spots, eq(spots.id, campaigns.spotId))
    .where(eq(campaigns.id, campaignId));
  if (!campaign) return null;

  const [participants, organizers, updates, [impact]] = await Promise.all([
    db
      .select({
        userId: campaignParticipants.userId,
        status: campaignParticipants.status,
        joinedAt: campaignParticipants.joinedAt,
        name: profiles.displayName,
        avatar: profiles.avatar,
      })
      .from(campaignParticipants)
      .innerJoin(profiles, eq(profiles.id, campaignParticipants.userId))
      .where(eq(campaignParticipants.campaignId, campaignId))
      .orderBy(asc(campaignParticipants.joinedAt)),
    db
      .select({ userId: groupMembers.userId, role: groupMembers.role, name: profiles.displayName, avatar: profiles.avatar })
      .from(groupMembers)
      .innerJoin(profiles, eq(profiles.id, groupMembers.userId))
      .where(and(eq(groupMembers.groupId, campaign.groupId), inArray(groupMembers.role, ["owner", "organizer"])))
      .orderBy(asc(groupMembers.role)),
    db
      .select({
        id: campaignUpdates.id,
        kind: campaignUpdates.kind,
        body: campaignUpdates.body,
        image: campaignUpdates.image,
        createdAt: campaignUpdates.createdAt,
        author: profiles.displayName,
      })
      .from(campaignUpdates)
      .leftJoin(profiles, eq(profiles.id, campaignUpdates.authorId))
      .where(eq(campaignUpdates.campaignId, campaignId))
      .orderBy(desc(campaignUpdates.createdAt)),
    db.select().from(campaignImpactReports).where(eq(campaignImpactReports.campaignId, campaignId)),
  ]);
  return { ...campaign, participants, organizers, updates, impact: impact ?? null };
}

export type CampaignDetail = NonNullable<Awaited<ReturnType<typeof getCampaignDetail>>>;

export async function listFeed(db: DbOrTx, opts: { kind?: UpdateKind; limit?: number } = {}) {
  return db
    .select({
      id: campaignUpdates.id,
      kind: campaignUpdates.kind,
      body: campaignUpdates.body,
      image: campaignUpdates.image,
      createdAt: campaignUpdates.createdAt,
      author: profiles.displayName,
      authorAvatar: profiles.avatar,
      campaignId: campaigns.id,
      campaignTitle: campaigns.title,
      campaignType: campaigns.type,
      groupName: groups.name,
      groupSlug: groups.slug,
    })
    .from(campaignUpdates)
    .innerJoin(campaigns, eq(campaigns.id, campaignUpdates.campaignId))
    .innerJoin(groups, eq(groups.id, campaigns.groupId))
    .leftJoin(profiles, eq(profiles.id, campaignUpdates.authorId))
    .where(opts.kind ? eq(campaignUpdates.kind, opts.kind) : undefined)
    .orderBy(desc(campaignUpdates.createdAt))
    .limit(opts.limit ?? 30);
}
