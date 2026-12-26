import { test, expect } from "@playwright/test";
import { fileUrl, track, assertClean } from "./helpers.mjs";

const LOCAL_PAGES = [
  ["index.html?intro=0", "The Moonlit Route"],
  ["worlds/burundi.html", "Burundi"],
  ["worlds/india.html", "India"],
  ["worlds/dubai.html", "Dubai"],
  ["worlds/london.html", "London"],
  ["worlds/ethiopia.html", "Ethiopia"],
  ["about-burundi.html", "Burundi"],
  ["projects/india-chapter.html", "India"],
  ["projects/dubai-chapter.html", "Dubai"],
  ["projects/london-chapter.html", "London"],
  ["projects/software-study.html", "Software"],
  ["projects/starter-template.html", ""]
];

test.describe("file:// — the whole site is truly local", () => {
  test("all twelve pages load directly from disk with zero external requests or console errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
    const external = [];
    page.on("request", (req) => { if (!req.url().startsWith("file:")) external.push(req.url()); });
    const failures = [];
    page.on("requestfailed", (req) => failures.push(req.url() + " " + (req.failure()?.errorText || "")));

    for (const [path, titlePart] of LOCAL_PAGES) {
      await page.goto(fileUrl(path), { waitUntil: "load" });
      if (path.startsWith("index")) {
        await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 15000 });
        await expect(page.locator("[data-odyssey]")).toHaveClass(/is-entered/);
      } else {
        await page.waitForTimeout(330);
      }
      expect(page.url()).toMatch(/^file:/);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.title()).toContain(titlePart);
    }
    expect(external, "network requests made from file://: " + external.join(", ")).toEqual([]);
    expect(failures, "failed file requests: " + failures.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// overture → sound → cast to India; Jaipur tab + block print still work", async ({ page }) => {
    const errors = track(page);
    const external = [];
    page.on("request", (req) => { if (!req.url().startsWith("file:")) external.push(req.url()); });
    await page.goto(fileUrl("index.html"), { waitUntil: "load" });
    await expect(page.locator("[data-overture]")).toBeVisible();
    await page.locator('[data-enter="sound"]').click();
    await expect(page.locator("[data-overture]")).toBeHidden();
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 15000 });
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().running), { timeout: 5000 }).toBe(true);
    await page.locator('[data-shore="india"]').click();
    await expect(page.locator("[data-sel-name]")).toHaveText("India");
    await page.locator("[data-line]").waitFor({ state: "attached" });
    const line = await page.locator("[data-line]").getAttribute("d");
    expect(line).toMatch(/^M /);
    await page.locator("[data-cast]").click();
    await page.waitForURL(/worlds\/india\.html/, { timeout: 12000 });
    await expect(page.locator("body")).toHaveAttribute("data-world", "india");
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().theme)).toBe("india");
    expect(page.url()).toMatch(/^file:/);

    await page.locator('[data-place-tab="jaipur"]').click();
    await expect(page.locator(".wh-scene.is-current")).toHaveAttribute("data-scene-place", "jaipur");
    await page.locator("[data-print-widget]").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const cell = page.locator(".print-cell").nth(0);
    await cell.click();
    await expect(cell).toHaveAttribute("data-motif", "1");
    expect(external, "external requests from file://: " + external.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// CV print button works without a server", async ({ page }) => {
    const errors = track(page);
    await page.goto(fileUrl("about-burundi.html"), { waitUntil: "load" });
    await page.waitForTimeout(500);
    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
    await page.locator("[data-print-cv]").click();
    await expect.poll(() => page.evaluate(() => window.__printCalls)).toBe(1);
    await expect(page.locator(".cv-print-meta")).toContainText("Ethiopia");
    assertClean(errors);
  });
});
