import { and, desc, eq, sql } from "drizzle-orm";
import { recordActivity } from "@/features/gamification/server/activity";
import { recordEvent } from "@/features/gamification/server/service";
import { spots, surfSessions } from "@/lib/db/schema";
import type { DbOrTx } from "@/lib/db/types";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { durationMinutes } from "../domain";
import type { SessionInput } from "../schema";

function values(input: SessionInput) {
  const duration = durationMinutes(input.startedAt, input.endedAt);
  if (!duration) throw new ValidationError("The session must end after it starts.", { endedAt: ["Must be after the start."] });
  return {
    spotId: input.spotId,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    durationMinutes: duration,
    waveSize: input.waveSize ?? null,
    wind: input.wind ?? null,
    waterClarity: input.waterClarity ?? null,
    conditionsNote: input.conditionsNote,
    peopleEstimate: input.peopleEstimate ?? null,
    activities: input.activities,
    swimmers: input.swimmers ?? null,
    practitioners: input.practitioners ?? null,
    boatsFishing: input.boatsFishing ?? null,
    boatsLeisure: input.boatsLeisure ?? null,
    boatsSailing: input.boatsSailing ?? null,
    productsUsed: input.productsUsed,
  };
}

export async function logSession(db: DbOrTx, userId: string, input: SessionInput, now = new Date()) {
  if (input.startedAt.getTime() > now.getTime() + 5 * 60_000) {
    throw new ValidationError("Sessions are logged after they happen.", { startedAt: ["This start time is in the future."] });
  }
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(surfSessions).values({ userId, ...values(input) }).returning({ id: surfSessions.id });
    await recordEvent(tx, { userId, source: "session_logged", refId: row.id }, now);
    await recordActivity(tx, userId, "session.logged");
    return row;
  });
}

async function ownSession(db: DbOrTx, userId: string, sessionId: string) {
  const [row] = await db.select({ userId: surfSessions.userId }).from(surfSessions).where(eq(surfSessions.id, sessionId));
  if (!row) throw new NotFoundError("Session");
  if (row.userId !== userId) throw new ForbiddenError("You can only change your own sessions.");
}

export async function updateSession(db: DbOrTx, userId: string, sessionId: string, input: SessionInput) {
  await ownSession(db, userId, sessionId);
  await db.update(surfSessions).set(values(input)).where(eq(surfSessions.id, sessionId));
}

export async function deleteSession(db: DbOrTx, userId: string, sessionId: string) {
  await ownSession(db, userId, sessionId);
  await db.delete(surfSessions).where(and(eq(surfSessions.id, sessionId), eq(surfSessions.userId, userId)));
}

export async function listMySessions(db: DbOrTx, userId: string, limit = 50) {
  return db
    .select({
      id: surfSessions.id,
      startedAt: surfSessions.startedAt,
      durationMinutes: surfSessions.durationMinutes,
      waveSize: surfSessions.waveSize,
      wind: surfSessions.wind,
      activities: surfSessions.activities,
      peopleEstimate: surfSessions.peopleEstimate,
      spotName: spots.name,
      spotCity: spots.city,
    })
    .from(surfSessions)
    .innerJoin(spots, eq(spots.id, surfSessions.spotId))
    .where(eq(surfSessions.userId, userId))
    .orderBy(desc(surfSessions.startedAt))
    .limit(limit);
}

export async function getSession(db: DbOrTx, userId: string, sessionId: string) {
  const [row] = await db.select().from(surfSessions).where(eq(surfSessions.id, sessionId));
  if (!row) return null;
  if (row.userId !== userId) throw new ForbiddenError("You can only view your own sessions.");
  return row;
}

export async function mySessionTotals(db: DbOrTx, userId: string) {
  const [row] = await db
    .select({
      sessions: sql<number>`count(*)::int`,
      minutes: sql<number>`coalesce(sum(${surfSessions.durationMinutes}), 0)::int`,
      spots: sql<number>`count(distinct ${surfSessions.spotId})::int`,
    })
    .from(surfSessions)
    .where(eq(surfSessions.userId, userId));
  return row;
}
