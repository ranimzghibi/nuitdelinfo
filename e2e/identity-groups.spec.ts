import { expect, test } from "./fixtures";
import { DEMO, signIn, signOut, unique } from "./helpers";

test.describe("identity", () => {
  test("flow 1 — create an account and land on the profile", async ({ page }) => {
    const email = `${Date.now().toString(36)}@surf.test`;
    await page.goto("/sign-up");
    await page.getByLabel("Display name").fill("Nour");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("short");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Use at least 8 characters.")).toBeVisible();

    await page.getByLabel("Password").fill("wave-rider-2026");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/me\?welcome=1/);
    await expect(page.getByText("Welcome aboard, Nour!")).toBeVisible();
  });

  test("flow 2 — sign in with a demo account, protected pages redirect back", async ({ page }) => {
    await page.goto("/me");
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fme/);
    await page.getByRole("button", { name: /Lina/ }).click();
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/me$/);
    await expect(page.getByRole("heading", { name: "Your ocean log" })).toBeVisible();
  });

  test("rejects a wrong password with a generic message", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(DEMO.lina.email);
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Invalid email or password.")).toBeVisible();
  });
});

test.describe("groups", () => {
  test("flow 5 — create a private group and invite a member", async ({ page }) => {
    const name = unique("E2E Wave Crew");
    await signIn(page, DEMO.lina.email, "/groups/new");
    await page.getByLabel("Group name").fill(name);
    await page.getByText("Invite only").click();
    await page.getByRole("button", { name: "Create group" }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.getByText("Group Owner", { exact: true })).toBeVisible();

    const invitePath = (await page.locator("code").filter({ hasText: "/join/" }).textContent())!.trim();
    await signOut(page);

    await signIn(page, DEMO.amira.email, invitePath);
    await page.getByRole("button", { name: "Accept invitation" }).click();
    await expect(page).toHaveURL(/joined=1/);
    await expect(page.getByText("Amira (you)")).toBeVisible();
  });
});
