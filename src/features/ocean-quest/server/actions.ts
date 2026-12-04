"use server";

import { randomInt } from "node:crypto";
import { desc, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { CLIENT_EVENTS } from "@/features/gamification/domain/activity";
import { recordActivity } from "@/features/gamification/server/activity";
import { communityValidatedPoints } from "@/features/gamification/server/queries";
import { listProducts } from "@/features/smart-gear/server/catalog";
import { authedAction, publicAction } from "@/lib/actions";
import { campaigns, environmentalReports } from "@/lib/db/schema";
import { NotFoundError } from "@/lib/errors";
import { jackpotEffects, jackpotState } from "../domain/jackpot";
import { cardById } from "./cards";
import { flipCard, spinWheel } from "./service";

export const spinWheelAction = authedAction("spin-wheel", z.object({}), async (_input, { db, user }) => {
  const result = await spinWheel(db, user.id);
  revalidatePath("/quest");
  // The odds used for this draw travel back so the reveal can show them.
  return { segment: result.segment, category: result.category, mission: result.mission, odds: result.odds };
});

export const flipCardAction = authedAction("flip-card", z.object({ cardId: z.string().max(120) }), async ({ cardId }, { db, user }) => {
  const tier = jackpotEffects(jackpotState(await communityValidatedPoints(db))).deckTier;
  const card = cardById(cardId, tier);
  if (!card) throw new NotFoundError("Card");
  return { completed: await flipCard(db, user.id, card) };
});

/** Only low-value, browser-observable events (high-value ones come from services). */
const clientOnly = CLIENT_EVENTS.filter((e) => e !== "card.read" && e !== "safety_card.read") as [string, ...string[]];
export const trackActivityAction = authedAction("track-activity", z.object({ event: z.enum(clientOnly) }), async ({ event }, { db, user }) => ({
  completed: await recordActivity(db, user.id, event as (typeof CLIENT_EVENTS)[number]),
}));

/** “Feeling lucky”: a random place to discover (a casino-style random mode, no stakes). */
export const feelingLuckyAction = publicAction("feeling-lucky", z.object({}), async (_input, { db }) => {
  const [upcoming, reports] = await Promise.all([
    db.select({ id: campaigns.id }).from(campaigns).where(gte(campaigns.startsAt, new Date())).limit(20),
    db.select({ id: environmentalReports.id }).from(environmentalReports).orderBy(desc(environmentalReports.observedAt)).limit(20),
  ]);
  const doors = [
    ...upcoming.map((c) => `/campaigns/${c.id}`),
    ...reports.map((r) => `/reports/${r.id}`),
    ...listProducts().map((p) => `/gear/${p.slug}?level=${["beginner", "intermediate", "expert"][randomInt(0, 3)]}`),
    "/challenges",
    "/explore",
  ];
  return { href: doors[randomInt(0, doors.length)] };
});
