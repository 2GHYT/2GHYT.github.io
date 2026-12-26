import { test, expect } from "@playwright/test";
import { fileUrl, track, assertClean, ensureScore, musicState, waitMapReady } from "./helpers.mjs";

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
    page.on("requestfailed", (req) => { const t = req.failure()?.errorText || ""; if (!/ERR_ABORTED/.test(t)) failures.push(req.url() + " " + t); });

    for (const [path, titlePart] of LOCAL_PAGES) {
      await page.goto(fileUrl(path), { waitUntil: "load" });
      if (path.startsWith("index")) {
        await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 15000 });
        await expect(page.locator("[data-odyssey]")).toHaveClass(/is-entered/);
      } else {
        await page.waitForTimeout(500);
      }
      expect(page.url()).toMatch(/^file:/);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.title()).toContain(titlePart);
    }
    expect(external, "network requests made from file://: " + external.join(", ")).toEqual([]);
    expect(failures, "failed file requests: " + failures.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// portal: home score → cast India → Jaipur photo + block print → pager Dubai → Back home; zero network", async ({ page }) => {
    const errors = track(page);
    const external = [];
    page.on("request", (req) => { if (!req.url().startsWith("file:")) external.push(req.url()); });
    await page.goto(fileUrl("index.html?intro=0"), { waitUntil: "load" });
    await waitMapReady(page);
    await ensureScore(page);
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await page.locator('[data-shore="india"]').click();
    await expect.poll(async () => (await musicState(page)).theme).toBe("india");
    await page.locator("[data-cast]").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 15000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Every street");
    await expect.poll(() => page.url()).toMatch(/index\.html\?intro=0#world\/india$/);
    await expect.poll(async () => (await musicState(page)).theme).toBe("india");
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);

    await frame.locator('[data-place-tab="jaipur"]').click();
    await expect(frame.locator("body")).toHaveAttribute("data-place", "jaipur");
    await page.waitForTimeout(1200);
    await expect(frame.locator(".wh-photo.is-current")).toHaveAttribute("src", /india-jaipur-hero\.webp/);
    await expect(frame.locator('.place-panel.is-active img')).toHaveJSProperty("complete", true);
    await frame.locator("[data-print-widget]").scrollIntoViewIfNeeded();
    await frame.locator(".print-cell").nth(0).click();
    await expect(frame.locator(".print-cell").nth(0)).toHaveAttribute("data-motif", "1");

    await frame.locator(".world-pager .pager-step--next").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalId), { timeout: 12000 }).toBe("dubai");
    await expect(frame.locator("h1")).toContainText("Where the desert keeps time");
    await expect.poll(() => page.url()).toMatch(/#world\/dubai$/);
    await expect.poll(async () => (await musicState(page)).theme).toBe("dubai");
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);

    await page.evaluate(() => history.back());
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalId), { timeout: 8000 }).toBe("india");
    await expect(frame.locator("h1")).toContainText("Every street");
    await page.evaluate(() => history.back());
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 8000 }).toBe(false);
    await expect(page.locator("[data-world-portal]")).toBeHidden();
    await expect(page.locator("h1")).toContainText("A line cast");
    expect(page.url()).not.toContain("#world/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    expect(external, "external requests from file://: " + external.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// direct world: block print, photos, Jaipur switch and music work from disk without a server", async ({ page }) => {
    const errors = track(page);
    const external = [];
    page.on("request", (req) => { if (!req.url().startsWith("file:")) external.push(req.url()); });
    await page.goto(fileUrl("worlds/india.html"), { waitUntil: "load" });
    await page.waitForTimeout(700);
    await ensureScore(page);
    expect((await musicState(page)).theme).toBe("india");
    await expect(page.locator(".wh-photo.is-current")).toHaveAttribute("src", /india-delhi-hero\.webp/);
    expect(await page.locator(".wh-photo.is-current").evaluate((i) => i.complete && i.naturalWidth > 100)).toBe(true);
    await page.locator('[data-place-tab="jaipur"]').click();
    await page.waitForTimeout(1200);
    await expect(page.locator(".wh-photo.is-current")).toHaveAttribute("src", /india-jaipur-hero\.webp/);
    await page.locator("[data-print-widget]").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.locator(".print-cell").nth(0).click();
    await expect(page.locator(".print-cell").nth(0)).toHaveAttribute("data-motif", "1");
    expect(external, "external requests from file://: " + external.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// CV print button works without a server", async ({ page }) => {
    const errors = track(page);
    await page.goto(fileUrl("about-burundi.html"), { waitUntil: "load" });
    await page.waitForTimeout(500);
    await expect(page.locator("#bio")).toContainText("Nyanza-Lac");
    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
    await page.locator("[data-print-cv]").click();
    await expect.poll(() => page.evaluate(() => window.__printCalls)).toBe(1);
    await expect(page.locator(".cv-print-meta")).toContainText("Ethiopia");
    assertClean(errors);
  });
});
