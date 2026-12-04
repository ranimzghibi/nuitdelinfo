import type { GoalUnit } from "./types";

type Timing = { startsAt: Date; durationMinutes: number; status: "published" | "completed" | "cancelled" };

export function endsAt(c: Pick<Timing, "startsAt" | "durationMinutes">): Date {
  return new Date(c.startsAt.getTime() + c.durationMinutes * 60_000);
}

/** Registration is open until the campaign starts. */
export function isJoinable(c: Timing, now: Date): boolean {
  return c.status === "published" && c.startsAt.getTime() > now.getTime();
}

/** Attendance and results can be recorded once the action has started. */
export function hasStarted(c: Pick<Timing, "startsAt">, now: Date): boolean {
  return c.startsAt.getTime() <= now.getTime();
}

export type ImpactValues = {
  participantsPresent: number;
  bagsCollected: number | null;
  estimatedKg: number | null;
  peopleReached: number | null;
};

/**
 * Progress toward the measurable goal. Participant goals count registrations
 * before the event and verified attendance after; result goals come only from
 * the impact report (and say whether it is declared or verified).
 */
export function goalProgress(
  unit: GoalUnit,
  target: number,
  counts: { registered: number; attended: number },
  impact: (ImpactValues & { status: "declared" | "verified" }) | null,
): { value: number; target: number; source: "registrations" | "attendance" | "declared" | "verified" | "none" } {
  if (unit === "participants") {
    return impact
      ? { value: counts.attended, target, source: "attendance" }
      : { value: counts.registered, target, source: "registrations" };
  }
  if (!impact) return { value: 0, target, source: "none" };
  const value =
    unit === "bags"
      ? (impact.bagsCollected ?? 0)
      : unit === "kg"
        ? (impact.estimatedKg ?? 0)
        : unit === "people_reached"
          ? (impact.peopleReached ?? 0)
          : impact.participantsPresent;
  return { value, target, source: impact.status };
}
