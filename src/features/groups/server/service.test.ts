import { beforeAll, describe, expect, it } from "vitest";
import { registerUser } from "@/features/identity/server/service";
import type { Db } from "@/lib/db/types";
import { ConflictError, ForbiddenError } from "@/lib/errors";
import { createTestDb } from "@/test/db";
import { getGroupBySlug } from "./queries";
import {
  createGroup,
  getRole,
  joinByInvite,
  joinPublicGroup,
  leaveGroup,
  regenerateInviteCode,
  setMemberRole,
  transferOwnership,
} from "./service";

describe("groups service", () => {
  let db: Db;
  let owner: string, member: string, outsider: string;
  let groupId: string, slug: string;

  beforeAll(async () => {
    db = await createTestDb();
    const reg = (name: string) => registerUser(db, { displayName: name, email: `${name}@ocean.test`, password: "password-123" });
    [owner, member, outsider] = (await Promise.all([reg("lina"), reg("youssef"), reg("sami")])).map((u) => u.id);
    ({ id: groupId, slug } = await createGroup(db, owner, {
      name: "Hammamet Ocean Guardians",
      description: "",
      visibility: "private",
    }));
  });

  it("creates the group with a slug and its creator as owner", async () => {
    expect(slug).toBe("hammamet-ocean-guardians");
    expect(await getRole(db, groupId, owner)).toBe("owner");
  });

  it("rejects a duplicate group name", async () => {
    await expect(createGroup(db, member, { name: "Hammamet Ocean Guardians", description: "", visibility: "public" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("keeps private groups invite-only and joins through the code idempotently", async () => {
    await expect(joinPublicGroup(db, member, groupId)).rejects.toBeInstanceOf(ForbiddenError);
    const group = await getGroupBySlug(db, slug);
    await joinByInvite(db, member, group!.inviteCode.toLowerCase());
    await joinByInvite(db, member, group!.inviteCode);
    expect(await getRole(db, groupId, member)).toBe("member");
  });

  it("only lets the owner change roles, never their own", async () => {
    await expect(setMemberRole(db, member, { groupId, userId: owner, role: "member" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(setMemberRole(db, owner, { groupId, userId: owner, role: "member" })).rejects.toBeInstanceOf(ConflictError);
    await setMemberRole(db, owner, { groupId, userId: member, role: "organizer" });
    expect(await getRole(db, groupId, member)).toBe("organizer");
  });

  it("lets organizers rotate the invite but not outsiders", async () => {
    await expect(regenerateInviteCode(db, outsider, groupId)).rejects.toBeInstanceOf(ForbiddenError);
    expect(await regenerateInviteCode(db, member, groupId)).toMatch(/^[A-Z2-9]{8}$/);
  });

  it("forbids the owner from leaving until ownership is transferred", async () => {
    await expect(leaveGroup(db, owner, groupId)).rejects.toBeInstanceOf(ConflictError);
    await transferOwnership(db, owner, { groupId, userId: member });
    expect(await getRole(db, groupId, member)).toBe("owner");
    expect(await getRole(db, groupId, owner)).toBe("organizer");
    await leaveGroup(db, owner, groupId);
    expect(await getRole(db, groupId, owner)).toBeNull();
  });
});
