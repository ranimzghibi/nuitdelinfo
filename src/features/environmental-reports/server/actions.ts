"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authedAction } from "@/lib/actions";
import { reportIdSchema, reportSchema } from "../schema";
import { confirmReport, createReport, verifyReport } from "./service";

export const createReportAction = authedAction("create-report", reportSchema, async (input, { db, user }) => {
  const { id } = await createReport(db, user.id, input);
  revalidatePath("/reports");
  revalidatePath("/explore");
  redirect(`/reports/${id}?created=1`);
});

export const confirmReportAction = authedAction("confirm-report", reportIdSchema, async ({ reportId }, { db, user }) => {
  await confirmReport(db, user.id, reportId);
  revalidatePath(`/reports/${reportId}`);
  revalidatePath("/reports");
});

export const verifyReportAction = authedAction("verify-report", reportIdSchema, async ({ reportId }, { db, user }) => {
  await verifyReport(db, user.id, reportId);
  revalidatePath(`/reports/${reportId}`);
  revalidatePath("/reports");
});
