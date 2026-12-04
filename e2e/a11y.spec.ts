import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { DEMO, signIn } from "./helpers";

const PAGES = ["/", "/explore", "/campaigns", "/groups", "/challenges", "/gear", "/gear/velo-gravel-grvl-af?level=beginner", "/quest", "/surf/new", "/reports/new"];

test.describe("accessibility (axe, WCAG 2.2 A/AA)", () => {
  for (const path of PAGES) {
    test(`no serious or critical violations on ${path}`, async ({ page }) => {
      await signIn(page, DEMO.lina.email, "/me");
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        // Map tiles are third-party imagery inside a decorative canvas-like pane.
        .exclude(".leaflet-container")
        .analyze();
      const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      const report = serious.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
      expect(report, report.join("\n")).toEqual([]);
    });
  }
});
