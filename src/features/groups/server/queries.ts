import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { groupMembers, groups, profiles, spots } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";

const memberCount = sql<number>`(select count(*)::int from ${groupMembers} where ${groupMembers.groupId} = ${groups.id})`;

export async function listGroups(db: DbOrTx) {
  return db
    .select({
      id: groups.id,
      name: groups.name,
      slug: groups.slug,
      description: groups.description,
      visibility: groups.visibility,
      members: memberCount,
      spot: spots.city,
    })
    .from(groups)
    .leftJoin(spots, eq(spots.id, groups.homeSpotId))
    .orderBy(desc(memberCount), asc(groups.name));
}

export async function getGroupBySlug(db: DbOrTx, slug: string) {
  const [group] = await db
    .select({
      id: groups.id,
      name: groups.name,
      slug: groups.slug,
      description: groups.description,
      visibility: groups.visibility,
      inviteCode: groups.inviteCode,
      createdAt: groups.createdAt,
      spotName: spots.name,
      spotCity: spots.city,
    })
    .from(groups)
    .leftJoin(spots, eq(spots.id, groups.homeSpotId))
    .where(eq(groups.slug, slug));
  if (!group) return null;
  const members = await db
    .select({
      userId: groupMembers.userId,
      role: groupMembers.role,
      joinedAt: groupMembers.joinedAt,
      name: profiles.displayName,
      avatar: profiles.avatar,
    })
    .from(groupMembers)
    .innerJoin(profiles, eq(profiles.id, groupMembers.userId))
    .where(eq(groupMembers.groupId, group.id))
    .orderBy(sql`case ${groupMembers.role} when 'owner' then 0 when 'organizer' then 1 else 2 end`, asc(profiles.displayName));
  return { ...group, members };
}

/** Groups the user belongs to, with their role (used for "act as group" pickers). */
export async function groupsForUser(db: DbOrTx, userId: string) {
  return db
    .select({ id: groups.id, name: groups.name, slug: groups.slug, role: groupMembers.role })
    .from(groupMembers)
    .innerJoin(groups, eq(groups.id, groupMembers.groupId))
    .where(eq(groupMembers.userId, userId))
    .orderBy(asc(groups.name));
}

export async function groupNames(db: DbOrTx, ids: string[]) {
  if (ids.length === 0) return [];
  return db.select({ id: groups.id, name: groups.name, slug: groups.slug }).from(groups).where(inArray(groups.id, ids));
}
