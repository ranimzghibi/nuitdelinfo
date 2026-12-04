import { inArray } from "drizzle-orm";
import { createChallengeSchema } from "@/features/challenges/schema";
import { createChallenge, finalizeIfEnded, respondToChallenge } from "@/features/challenges/server/service";
import { challenges } from "../schema";
import type { SeedContext } from "./index";

const DAY = 86_400_000;

/** One live, one finished (frozen), one open to all, one pending invitation (used in the jury demo). */
export async function seedChallenges({ db, now, userIds: u, groupIds: g }: SeedContext): Promise<void> {
  const at = (d: number) => new Date(now.getTime() + d * DAY);
  const hammamet = g["hammamet-ocean-guardians"];
  const basque = g["basque-coast-riders"];
  const sousse = g["sousse-blue-wave"];
  const ids: string[] = [];
  const make = async (by: string, raw: Record<string, unknown>, createdAt: Date) => {
    const { id } = await createChallenge(db, by, createChallengeSchema.parse(raw), createdAt);
    ids.push(id);
    return id;
  };

  const live = await make(u.lina, { hostGroupId: hammamet, template: "beach_guardians", title: "Beach Guardians: Hammamet vs Sousse", description: "Who brings more volunteers to beach cleanups this month?", opponentGroupId: sousse, startsAt: at(-14), endsAt: at(10), goalTarget: 10 }, at(-15));
  await respondToChallenge(db, u.sami, { challengeId: live, groupId: sousse, accept: true }, at(-14));

  const done = await make(u.marc, { hostGroupId: basque, template: "ocean_explorer", title: "Ocean Explorer: autumn edition", description: "Document as many spots as possible with sessions and confirmed observations.", opponentGroupId: hammamet, startsAt: at(-30), endsAt: at(-2), goalTarget: 8 }, at(-31));
  await respondToChallenge(db, u.lina, { challengeId: done, groupId: hammamet, accept: true }, at(-29));
  await finalizeIfEnded(db, done, at(-1));

  await make(u.ines, { hostGroupId: basque, template: "plastic_awareness", title: "Plastic Awareness Month", description: "Open to every group: run verified awareness and education actions.", openToCommunity: true, startsAt: at(2), endsAt: at(32), goalTarget: 4 }, at(-1));

  // Pending: Sousse invites Hammamet — accepted live during the demo (scene 4).
  await make(u.sami, { hostGroupId: sousse, template: "community_impact", title: "Community Impact Cup", description: "Which group best reaches the goals it sets for its campaigns?", opponentGroupId: hammamet, startsAt: at(-1), endsAt: at(21), goalTarget: 100 }, at(-1));

  await db.update(challenges).set({ isDemo: true }).where(inArray(challenges.id, ids));
}
