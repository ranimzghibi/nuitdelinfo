import { expect, type Page } from "@playwright/test";

export const DEMO = {
  lina: { email: "lina@oceanpulse.demo", name: "Lina" },
  youssef: { email: "youssef@oceanpulse.demo", name: "Youssef" },
  amira: { email: "amira@oceanpulse.demo", name: "Amira" },
  marc: { email: "marc@oceanpulse.demo", name: "Marc" },
} as const;
export const DEMO_PASSWORD = "oceanpulse";

export async function signIn(page: Page, email: string, next = "/me") {
  await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(next.replace(/[/?]/g, "\\$&")));
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: /open account menu/i }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
}

export const unique = (prefix: string) => `${prefix} ${Date.now().toString(36)}`;
