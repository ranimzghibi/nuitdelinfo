import { joinByInvite, joinPublicGroup, createGroup, setMemberRole } from "@/features/groups/server/service";
import { getGroupBySlug } from "@/features/groups/server/queries";
import type { SeedContext } from "./index";

/** Three fictional groups (Tunisia + Basque coast) with owners, organizers and members. */
export async function seedGroups({ db, userIds: u, spotIds: s }: SeedContext): Promise<void> {
  const hammamet = await createGroup(db, u.lina, {
    name: "Hammamet Ocean Guardians",
    description: "Surfers and swimmers from Hammamet organising monthly beach cleanups and awareness days.",
    visibility: "public",
    homeSpotId: s.hammamet,
  });
  await joinPublicGroup(db, u.youssef, hammamet.id);
  await joinPublicGroup(db, u.amira, hammamet.id);
  await setMemberRole(db, u.lina, { groupId: hammamet.id, userId: u.youssef, role: "organizer" });

  const basque = await createGroup(db, u.marc, {
    name: "Basque Coast Riders",
    description: "A surf club from Biarritz and Anglet. Community surf days with a mission for the coast.",
    visibility: "private",
    homeSpotId: s.biarritz,
  });
  const code = (await getGroupBySlug(db, basque.slug))!.inviteCode;
  await joinByInvite(db, u.ines, code);
  await setMemberRole(db, u.marc, { groupId: basque.id, userId: u.ines, role: "organizer" });

  const sousse = await createGroup(db, u.sami, {
    name: "Sousse Blue Wave",
    description: "Students and divers from Sousse documenting floating litter and cleaning Boujaafar.",
    visibility: "public",
    homeSpotId: s.sousse,
  });
  await joinPublicGroup(db, u.amira, sousse.id);
}
