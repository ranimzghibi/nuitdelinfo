import { test as fresh } from "@playwright/test";
import { expect, test } from "./fixtures";
import { DEMO, signIn } from "./helpers";

test("scene 1 — landing with live figures @mobile", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Surf\. Connect\. Protect\./ })).toBeVisible();
  await expect(page.getByText("surf sessions logged")).toBeVisible();
  await expect(page.getByRole("link", { name: "Join the swell" }).first()).toBeVisible();
  await page.screenshot({ path: `test-results/landing-${info.project.name}.png` });
});

fresh("first visit plays the daylight intro once, and it can be skipped", async ({ page }) => {
  await page.goto("/");
  const intro = page.getByRole("dialog", { name: "Ocean Pulse introduction" });
  await expect(intro).toBeVisible();
  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(intro).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: /Surf\. Connect\. Protect\./ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("dialog", { name: "Ocean Pulse introduction" })).toHaveCount(0);
});

for (const path of ["/", "/explore", "/campaigns", "/gear/velo-gravel-grvl-af?level=expert", "/quest", "/challenges", "/surf/new", "/reports/new", "/me"]) {
  test(`no horizontal scroll on ${path} @mobile`, async ({ page }) => {
    test.skip(test.info().project.name !== "mobile", "phone-width check");
    await signIn(page, DEMO.lina.email, "/me");
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}
