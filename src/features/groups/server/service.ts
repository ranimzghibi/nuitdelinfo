import { randomBytes } from "node:crypto";
import { and, eq, like } from "drizzle-orm";
import { recordActivity } from "@/features/gamification/server/activity";
import { groupMembers, groups } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { slugify } from "@/lib/utils";
import { MANAGER_ROLES, type CreateGroupInput, type GroupRole } from "../schema";

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I ambiguity

export function generateInviteCode(length = 8): string {
  const bytes = randomBytes(length);
  return Array.from(bytes, (b) => INVITE_ALPHABET[b % INVITE_ALPHABET.length]).join("");
}

export async function getRole(db: DbOrTx, groupId: string, userId: string): Promise<GroupRole | null> {
  const [row] = await db
    .select({ role: groupMembers.role })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
  return row?.role ?? null;
}

/** Authorization guard shared by every module acting on behalf of a group. */
export async function requireGroupRole(
  db: DbOrTx,
  groupId: string,
  userId: string,
  allowed: GroupRole[] = MANAGER_ROLES,
): Promise<GroupRole> {
  const role = await getRole(db, groupId, userId);
  if (!role || !allowed.includes(role)) {
    throw new ForbiddenError("Only this group's organizers can do that.");
  }
  return role;
}

async function uniqueSlug(db: DbOrTx, name: string): Promise<string> {
  const base = slugify(name) || "group";
  const taken = await db.select({ slug: groups.slug }).from(groups).where(like(groups.slug, `${base}%`));
  const set = new Set(taken.map((t) => t.slug));
  if (!set.has(base)) return base;
  let i = 2;
  while (set.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

export async function createGroup(db: DbOrTx, ownerId: string, input: CreateGroupInput) {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: groups.id }).from(groups).where(eq(groups.name, input.name));
    if (existing) throw new ConflictError("A group with this name already exists.");
    const [group] = await tx
      .insert(groups)
      .values({
        name: input.name,
        slug: await uniqueSlug(tx, input.name),
        description: input.description,
        visibility: input.visibility,
        homeSpotId: input.homeSpotId ?? null,
        inviteCode: generateInviteCode(),
        createdBy: ownerId,
      })
      .returning({ id: groups.id, slug: groups.slug });
    await tx.insert(groupMembers).values({ groupId: group.id, userId: ownerId, role: "owner" });
    return group;
  });
}

async function addMember(db: DbOrTx, groupId: string, userId: string): Promise<boolean> {
  const rows = await db
    .insert(groupMembers)
    .values({ groupId, userId, role: "member" })
    .onConflictDoNothing()
    .returning({ userId: groupMembers.userId });
  if (rows.length > 0) await recordActivity(db, userId, "group.joined");
  return rows.length > 0;
}

/** Public groups can be joined directly; private ones need the invite link. */
export async function joinPublicGroup(db: DbOrTx, userId: string, groupId: string) {
  const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
  if (!group) throw new NotFoundError("Group");
  if (group.visibility !== "public") throw new ForbiddenError("This group is invite-only.");
  await addMember(db, groupId, userId);
  return group;
}

export async function joinByInvite(db: DbOrTx, userId: string, code: string) {
  const [group] = await db.select().from(groups).where(eq(groups.inviteCode, code.toUpperCase()));
  if (!group) throw new NotFoundError("Invitation");
  await addMember(db, group.id, userId);
  return group;
}

export async function leaveGroup(db: DbOrTx, userId: string, groupId: string) {
  const role = await getRole(db, groupId, userId);
  if (!role) return;
  if (role === "owner") throw new ConflictError("Transfer ownership before leaving your group.");
  await db.delete(groupMembers).where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
}

export async function setMemberRole(
  db: DbOrTx,
  actorId: string,
  input: { groupId: string; userId: string; role: "organizer" | "member" },
) {
  await requireGroupRole(db, input.groupId, actorId, ["owner"]);
  if (input.userId === actorId) throw new ConflictError("You cannot change your own role.");
  const target = await getRole(db, input.groupId, input.userId);
  if (!target) throw new NotFoundError("Member");
  if (target === "owner") throw new ConflictError("Use ownership transfer for the owner.");
  await db
    .update(groupMembers)
    .set({ role: input.role })
    .where(and(eq(groupMembers.groupId, input.groupId), eq(groupMembers.userId, input.userId)));
}

export async function transferOwnership(db: DbOrTx, actorId: string, input: { groupId: string; userId: string }) {
  await db.transaction(async (tx) => {
    await requireGroupRole(tx, input.groupId, actorId, ["owner"]);
    if (input.userId === actorId) throw new ConflictError("You already own this group.");
    if (!(await getRole(tx, input.groupId, input.userId))) throw new NotFoundError("Member");
    // Demote first: the one-owner unique index forbids two owners even briefly.
    await tx
      .update(groupMembers)
      .set({ role: "organizer" })
      .where(and(eq(groupMembers.groupId, input.groupId), eq(groupMembers.userId, actorId)));
    await tx
      .update(groupMembers)
      .set({ role: "owner" })
      .where(and(eq(groupMembers.groupId, input.groupId), eq(groupMembers.userId, input.userId)));
  });
}

export async function regenerateInviteCode(db: DbOrTx, actorId: string, groupId: string): Promise<string> {
  await requireGroupRole(db, groupId, actorId);
  const code = generateInviteCode();
  await db.update(groups).set({ inviteCode: code }).where(eq(groups.id, groupId));
  return code;
}
