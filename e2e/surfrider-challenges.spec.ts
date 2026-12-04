import { expect, test } from "./fixtures";
import { DEMO, signIn } from "./helpers";

test.describe("surfrider data", () => {
  test("flow 9 — log a surf session with Surfrider details", async ({ page }) => {
    await signIn(page, DEMO.amira.email, "/surf/new");
    await page.getByLabel("Spot").selectOption({ label: "Boujaafar Beach — Sousse, Tunisia" });
    await page.getByLabel("Start").fill("00:00");
    await page.getByLabel("End").fill("00:01");
    await expect(page.getByText("00:01")).toBeVisible();
    await page.getByText("Surfrider details (optional)").click();
    await page.getByLabel("Swimmers").fill("6");
    await page.getByText("Sunscreen").click();
    await page.getByRole("button", { name: "Log session" }).click();
    await expect(page).toHaveURL(/\/surf\?logged=1/);
    await expect(page.getByText("Session logged — thank you for the data!")).toBeVisible();
    await expect(page.getByText("Boujaafar Beach, Sousse").first()).toBeVisible();
  });

  test("flow 8 — report an environmental observation", async ({ page }) => {
    await signIn(page, DEMO.amira.email, "/reports/new");
    await page.getByText("Floating litter", { exact: true }).click();
    await page.getByLabel("Description").fill("A cluster of plastic bottles floating near the jetty.");
    await page.getByLabel("Nearest spot (optional)").selectOption({ label: "Boujaafar Beach — Sousse" });
    await page.getByRole("button", { name: "Report observation" }).click();
    await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}\?created=1/);
    await expect(page.getByRole("heading", { level: 1, name: "Floating litter" })).toBeVisible();
    await expect(page.getByText("not scientific water-quality analyses").filter({ visible: true }).first()).toBeVisible();
  });

  test("the Explore dashboard shows live figures and both CSV exports", async ({ page }) => {
    await signIn(page, DEMO.lina.email, "/explore");
    await expect(page.getByText("Sessions logged").first()).toBeVisible();
    await expect(page.getByText("Community activity per week (last 8 weeks)")).toBeVisible();
    await page.getByRole("button", { name: "Show as table" }).click();
    await expect(page.getByRole("columnheader", { name: "Observations" })).toBeVisible();
    const csv = await page.request.get("/api/export/sessions.csv");
    expect(csv.status()).toBe(200);
    const text = await csv.text();
    expect(text.split("\r\n")[0]).toContain("duration_hhmm");
    expect(text).not.toContain("@oceanpulse.demo");
    await page.screenshot({ path: "test-results/explore.png", fullPage: true });
  });
});

test.describe("challenges", () => {
  test("flow 6 — launch a challenge against another group", async ({ page }) => {
    await signIn(page, DEMO.lina.email, "/challenges/new");
    await page.getByLabel("Group to challenge").selectOption({ label: "Basque Coast Riders" });
    await page.getByLabel("Title").fill("Beach Guardians: winter cup");
    await page.getByRole("button", { name: "Launch challenge" }).click();
    await expect(page).toHaveURL(/\/challenges\/[0-9a-f-]{36}\?created=1/);
    await expect(page.getByRole("heading", { level: 1, name: "Beach Guardians: winter cup" })).toBeVisible();
    await expect(page.getByText("Pending invitation: Basque Coast Riders")).toBeVisible();
  });

  test("scene 4 — an invited group accepts the community challenge", async ({ page }) => {
    await signIn(page, DEMO.lina.email, "/challenges");
    await page.getByRole("link", { name: "Community Impact Cup" }).click();
    await page.getByRole("button", { name: "Accept challenge" }).click();
    await expect(page.getByText("Challenge accepted — good luck!")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Live leaderboard" })).toBeVisible();
  });
});
