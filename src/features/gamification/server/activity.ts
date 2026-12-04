import { and, eq } from "drizzle-orm";
import { missions, userMissions } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import type { ActivityEvent } from "../domain/activity";
import { notify, recordEvent } from "./service";

/**
 * An app event happened for this user: complete the matching active missions
 * and award their (capped) points. Returns the completed mission codes.
 */
export async function recordActivity(db: DbOrTx, userId: string, event: ActivityEvent): Promise<string[]> {
  const active = await db
    .select({ id: userMissions.id, code: missions.code, title: missions.title, points: missions.points })
    .from(userMissions)
    .innerJoin(missions, eq(missions.code, userMissions.missionCode))
    .where(and(eq(userMissions.userId, userId), eq(userMissions.status, "active"), eq(missions.triggerEvent, event)));
  for (const m of active) {
    await db.update(userMissions).set({ status: "completed", completedAt: new Date() }).where(eq(userMissions.id, m.id));
    await recordEvent(db, { userId, source: "mission_completed", refId: m.id, missionPoints: m.points });
    await notify(db, userId, { kind: "mission", title: `Mission complete: ${m.title}`, body: `+${m.points} points`, href: "/quest" });
  }
  return active.map((m) => m.code);
}
