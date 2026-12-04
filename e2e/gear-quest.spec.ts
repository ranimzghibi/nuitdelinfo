import { expect, test } from "./fixtures";
import { DEMO, signIn } from "./helpers";

test.describe("Smart Gear", () => {
  test("flow 10 — the bike sheet changes structure between Beginner and Expert", async ({ page }) => {
    await signIn(page, DEMO.marc.email, "/gear/velo-gravel-grvl-af?level=beginner");
    const main = page.getByRole("main");
    await expect(main.getByText("Technical product")).toBeVisible();
    await expect(main.getByRole("heading", { name: "Words explained" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Size guide" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Transmission" })).toHaveCount(0);
    await expect(main.getByText(/Rules-based text|AI-assisted text/)).toBeVisible();

    await page.getByRole("radio", { name: "Expert" }).click();
    await expect(page).toHaveURL(/level=expert/);
    await expect(main.getByRole("heading", { name: "Technical specifications" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Size-by-size values" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Transmission" })).toBeVisible();
    await expect(main.getByText(/structurationValues\[\d+\]/).first()).toBeVisible();
    await expect(main.getByText(/XXL is sold but not covered/)).toBeVisible();
    await page.screenshot({ path: "test-results/gear-expert.png", fullPage: true });

    await page.goto("/gear/chaussettes-rs-100?level=beginner");
    await expect(main.getByText("Simple product")).toBeVisible();
    await expect(main.getByRole("heading", { name: "Packs" })).toBeVisible();
    await page.screenshot({ path: "test-results/gear-socks-beginner.png", fullPage: true });
  });

  test("compare view aligns both products and never guesses", async ({ page }) => {
    await page.goto("/gear/compare");
    await expect(page.getByRole("columnheader", { name: /Chaussettes/ })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: /Vélo gravel/ })).toBeVisible();
    await expect(page.getByText("Not specified in the data").first()).toBeVisible();
  });
});

test.describe("Ocean Quest", () => {
  test("flow 11 — spin the Mission Wheel and flip a Mystery Card", async ({ page }) => {
    await signIn(page, DEMO.youssef.email, "/quest");
    await expect(page.getByRole("heading", { name: "Ocean Community Jackpot" })).toBeVisible();
    await expect(page.getByText("Your odds (personalised")).toBeVisible();
    await page.getByRole("button", { name: /Spin the wheel/ }).click();
    await expect(page.getByText("Jackpot! New mission")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("link", { name: /Go · \+\d+ pts/ })).toBeVisible();
    await page.waitForTimeout(1500); // let the takeover finish before the screenshot
    await page.screenshot({ path: "test-results/quest-reveal.png" });
    // The reveal takes over the screen; going back to the table closes it.
    await page.getByRole("button", { name: "Back to the table" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText(/Latest draw/)).toBeVisible();

    const card = page.getByRole("button", { name: /Mystery card/ }).first();
    await card.click();
    await expect(page.locator('button[aria-pressed="true"]').first()).toBeVisible();
    await page.waitForTimeout(900); // let the 3D flip finish before the screenshot
    await page.screenshot({ path: "test-results/quest.png", fullPage: true });
  });

  test("casino-themed 404 and the Konami easter egg", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(page.getByText("This card isn't in the deck.")).toBeVisible();
    for (const key of ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]) {
      await page.keyboard.press(key);
    }
    await expect(page.getByRole("dialog", { name: "Royal Flush of the Seas" })).toBeVisible();
  });
});
