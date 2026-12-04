import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { DEMO, signIn, signOut } from "./helpers";

function localDateTime(daysAhead: number): string {
  const d = new Date(Date.now() + daysAhead * 86_400_000);
  d.setHours(9, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T09:00`;
}

async function next(page: Page) {
  await page.getByRole("button", { name: "Next" }).click();
}

test.describe("campaigns", () => {
  test.describe.configure({ mode: "serial" });
  let campaignUrl = "";

  test("flow 3 — create “Clean Our Beach” in the Campaign Studio", async ({ page }) => {
    await signIn(page, DEMO.lina.email, "/campaigns/new");
    await page.getByRole("button", { name: "Discard draft" }).click();
    await expect(page.getByLabel("Organizing group")).toHaveValue(/.+/);
    await page.getByText("Beach Cleanup", { exact: true }).click();
    await next(page);

    await next(page);
    await expect(page.getByText("Use at least 4 characters.")).toBeVisible();
    await page.getByLabel("Campaign name").fill("Clean Our Beach");
    await page.getByLabel("Description").fill("Collective cleanup of the northern stretch of Yasmine beach with the group.");
    await page.getByLabel("Environmental objective").fill("Document and collect litter in a defined zone.");
    await next(page);

    await page.getByLabel("Beach").selectOption({ label: "Yasmine Hammamet Beach — Hammamet, Tunisia" });
    await page.getByLabel("Date and start time").fill(localDateTime(4));
    await next(page);
    await next(page); // goal defaults: 20 participants
    await next(page); // cover preset

    for (const box of await page.getByRole("checkbox").all()) await box.check();
    await next(page);
    await expect(page.getByRole("heading", { name: "Preview" })).toBeVisible();
    await page.getByRole("button", { name: "Publish campaign" }).click();

    await expect(page).toHaveURL(/\/campaigns\/[0-9a-f-]{36}\?published=1/);
    await expect(page.getByRole("heading", { level: 1, name: "Clean Our Beach" })).toBeVisible();
    await expect(page.getByText("is live!")).toBeVisible();
    campaignUrl = new URL(page.url()).pathname;
  });

  test("flow 4 — a member joins the campaign and progress updates", async ({ page }) => {
    await signIn(page, DEMO.amira.email, campaignUrl);
    await page.getByRole("button", { name: "Join campaign" }).click();
    await expect(page.getByText("You're in!")).toBeVisible();
    await expect(page.getByRole("button", { name: "Leave campaign" })).toBeVisible();
    await expect(page.getByText("1 / 20")).toBeVisible();
  });

  test("flow 7 — attendance, declared results and second-organizer verification", async ({ page }) => {
    await signIn(page, DEMO.lina.email, "/campaigns");
    await page.getByRole("tab", { name: "Past & results" }).click();
    await page.getByRole("link", { name: /Sunrise Cleanup at Yasmine/ }).click();
    await page.getByRole("link", { name: "Manage" }).click();
    for (const name of ["Youssef", "Amira"]) {
      await page.getByRole("listitem").filter({ hasText: name }).getByRole("button", { name: "Attended" }).click();
      await expect(page.getByText(`${name} marked as attended.`)).toBeVisible();
    }

    await page.getByRole("link", { name: "Record the campaign results →" }).click();
    await page.getByLabel("Bags of waste collected").fill("5");
    await page.getByLabel("Estimated weight (kg)").fill("12");
    await page.getByText("Plastic", { exact: true }).click();
    await page.getByLabel("Organizer comment").fill("Mostly bottle caps near the lifeguard tower.");
    await page.getByRole("button", { name: "Declare results" }).click();
    await expect(page.getByText("Declared · awaiting verification")).toBeVisible();
    await expect(page.getByText("You declared these results")).toBeVisible();
    const impactUrl = new URL(page.url()).pathname;
    await signOut(page);

    await signIn(page, DEMO.youssef.email, impactUrl);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Verify results" }).click();
    await expect(page.getByText("Verified by a second organizer")).toBeVisible();
  });
});
