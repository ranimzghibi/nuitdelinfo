import { beforeAll, describe, expect, it } from "vitest";
import { getUserProgress } from "@/features/gamification/server/queries";
import { createGroup } from "@/features/groups/server/service";
import { registerUser } from "@/features/identity/server/service";
import type { Db } from "@/lib/db/types";
import { ForbiddenError, ValidationError } from "@/lib/errors";
import { createTestDb } from "@/test/db";
import { reportSchema } from "../schema";
import { getReport } from "./queries";
import { confirmReport, createReport, verifyReport } from "./service";

const NOW = new Date("2026-12-03T18:00:00Z");

describe("environmental reports", () => {
  let db: Db;
  let reporter: string, neighbour: string, organizer: string, reportId: string;

  beforeAll(async () => {
    db = await createTestDb();
    const reg = async (n: string) => (await registerUser(db, { displayName: n, email: `${n}@r.test`, password: "password-123" })).id;
    [reporter, neighbour, organizer] = await Promise.all(["ines", "tom", "sami"].map(reg));
    await createGroup(db, organizer, { name: "Blue Wave", description: "", visibility: "public" });
  });

  const input = (observedAt = "2026-12-03T16:00Z") =>
    reportSchema.parse({ category: "floating_litter", description: "Plastic bags floating near the jetty.", lat: "35.83", lng: "10.64", observedAt, photo: undefined });

  it("creates a report with pending points and refuses future observations", async () => {
    await expect(createReport(db, reporter, input("2026-12-05T10:00Z"), NOW)).rejects.toBeInstanceOf(ValidationError);
    ({ id: reportId } = await createReport(db, reporter, input(), NOW));
    expect((await getUserProgress(db, reporter)).pendingPoints).toBe(10);
  });

  it("cannot be confirmed by its author", async () => {
    await expect(confirmReport(db, reporter, reportId)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("a confirmation by someone else validates the reporter's points (once)", async () => {
    await confirmReport(db, neighbour, reportId);
    await confirmReport(db, neighbour, reportId);
    const report = await getReport(db, reportId, neighbour);
    expect(report).toMatchObject({ status: "community_confirmed", confirmations: 1, confirmedByViewer: true });
    expect((await getUserProgress(db, reporter)).level.points).toBe(10);
    expect((await getUserProgress(db, neighbour)).level.points).toBe(2);
  });

  it("only organizers verify, never their own report", async () => {
    await expect(verifyReport(db, neighbour, reportId)).rejects.toBeInstanceOf(ForbiddenError);
    await verifyReport(db, organizer, reportId);
    expect((await getReport(db, reportId))?.status).toBe("organizer_verified");
  });
});
