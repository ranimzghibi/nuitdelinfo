import { test as base, expect } from "@playwright/test";

/**
 * Specs start with the landing intro already seen this session, as a returning
 * visitor would; the intro itself is covered by its own test in landing-mobile.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.addInitScript(() => {
      try {
        sessionStorage.setItem("op:intro-seen", "1");
      } catch {
        /* storage blocked: the intro will show and can be skipped */
      }
    });
    await provide(page);
  },
});

export { expect };
