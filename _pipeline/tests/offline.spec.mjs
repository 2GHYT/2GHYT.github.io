import { test, expect } from "@playwright/test";
import { fileUrl, track, assertClean, ensureScore, musicState, revealAll, noHorizontalOverflow, backToEntry } from "./helpers.mjs";

const LOCAL_PAGES = [
  ["index.html", "The Moonlit Route"],
  ["worlds/burundi.html", "Burundi"],
  ["worlds/india.html", "India"],
  ["worlds/dubai.html", "UAE"],
  ["worlds/ethiopia.html", "Ethiopia"],
  ["worlds/london.html", "UK"]
];

function watchExternal(page) {
  const external = [];
  page.on("request", (req) => { if (!req.url().startsWith("file:")) external.push(req.url()); });
  return external;
}

test.describe("file:// — the whole portfolio is truly local", () => {
  test("all six pages load directly from disk with zero external requests or console errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
    const external = watchExternal(page);
    const failures = [];
    page.on("requestfailed", (req) => { const t = req.failure()?.errorText || ""; if (!/ERR_ABORTED/.test(t)) failures.push(req.url() + " " + t); });

    for (const [path, titlePart] of LOCAL_PAGES) {
      await page.goto(fileUrl(path), { waitUntil: "load" });
      if (path.startsWith("index")) {
        await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 20000 });
        await expect(page.locator(".entry")).toBeVisible();
      } else {
        await page.waitForTimeout(650);
      }
      expect(page.url()).toMatch(/^file:/);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.title()).toContain(titlePart);
    }
    expect(external, "network requests made from file://: " + external.join(", ")).toEqual([]);
    expect(failures, "failed file requests: " + failures.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// entry: choose India → zoom, portal, code tabs + copy, pager Dubai, Back to the globe; zero network", async ({ page }, testInfo) => {
    const errors = track(page);
    const external = watchExternal(page);
    await page.goto(fileUrl("index.html"), { waitUntil: "load" });
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 20000 });
    await page.waitForTimeout(1700);
    await page.locator('[data-shore="india"]').click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 18000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Signals that read the room");
    await expect.poll(() => page.url()).toMatch(/index\.html#world\/india$/);
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await expect.poll(async () => (await musicState(page)).theme).toBe("india");
    expect((await musicState(page)).volume).toBeLessThanOrEqual(0.28);
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zooming)).toBe(false);

    // embedded file page still hosts the code viewer + copy
    await frame.locator("[data-code-tab]").nth(1).click();
    await expect(frame.locator("#panel-pins")).toBeVisible();
    await frame.locator("[data-copy-code]").click();
    await expect(frame.locator("[data-copy-status]")).toContainText(/copied|Clipboard unavailable/i);
    // Lazy gallery images load as each frame enters the viewport inside the portal.
    await frame.locator("#gallery").scrollIntoViewIfNeeded();
    const galleryImgs = frame.locator(".gallery-item img");
    const galleryCount = await galleryImgs.count();
    expect(galleryCount).toBe(5);
    for (let i = 0; i < galleryCount; i += 1) {
      await galleryImgs.nth(i).scrollIntoViewIfNeeded();
      await expect.poll(() => galleryImgs.nth(i).evaluate((img) => img.complete && img.naturalWidth > 100), { timeout: 8000 }).toBe(true);
    }

    await frame.locator(".pager-step--next").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalId), { timeout: 12000 }).toBe("dubai");
    await expect(frame.locator("h1")).toContainText("Systems before spectacle");
    await expect.poll(() => page.url()).toMatch(/#world\/dubai$/);
    await expect.poll(async () => (await musicState(page)).theme).toBe("dubai");

    await page.evaluate(() => history.back());
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalId), { timeout: 9000 }).toBe("india");
    await expect(frame.locator("h1")).toContainText("Signals that read the room");
    await page.evaluate(() => history.back());
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 9000 }).toBe(false);
    await expect(page.locator("[data-entry-zoom]")).toBeHidden();
    await expect(page.locator("h1")).toHaveText(/The Moonlit\s*Route\./);
    expect(page.url()).not.toContain("#world/");
    // resetView() eases back to the default globe view; wait for it to settle.
    await expect.poll(() => page.evaluate(() => window.AtlasMap.getState().zoom), { timeout: 8000 }).toBeLessThan(1.06);
    expect(external, "external requests from file://: " + external.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// deep link: a project card zooms to the work section inside the India page without a server", async ({ page }) => {
    const errors = track(page);
    const external = watchExternal(page);
    await page.goto(fileUrl("index.html"), { waitUntil: "load" });
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 20000 });
    await page.waitForTimeout(1700);
    await page.locator(".project-card__link").first().scrollIntoViewIfNeeded();
    await page.locator(".project-card__link").first().click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 18000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Signals that read the room");
    await expect.poll(() => page.url()).toMatch(/#world\/india$/);
    await expect.poll(() => frame.locator("#work").evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 240), { timeout: 8000 }).toBe(true);
    await expect(frame.locator("#work")).toContainText("Ultrasonic proximity");
    expect(external, "external requests from file://: " + external.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// direct India page: score nudge, photos, code tabs and videos work from disk", async ({ page }, testInfo) => {
    const errors = track(page);
    const external = watchExternal(page);
    await page.goto(fileUrl("worlds/india.html"), { waitUntil: "load" });
    await page.waitForTimeout(800);
    await expect(page.locator(".wh-photo.is-current")).toHaveAttribute("src", /india-delhi-hero\.webp/);
    expect(await page.locator(".wh-photo.is-current").evaluate((i) => i.complete && i.naturalWidth > 100)).toBe(true);
    const pre = await musicState(page);
    if (!pre.playing) await expect(page.locator("[data-music-nudge]")).toBeVisible();
    await ensureScore(page, "world");
    const m = await musicState(page);
    expect(m.theme).toBe("india");
    expect(m.playing).toBe(true);
    expect(m.volume).toBeLessThanOrEqual(0.28);
    await page.locator("[data-code-tab]").nth(2).click();
    await expect(page.locator("#panel-logic")).toBeVisible();
    await page.locator("[data-copy-code]").click();
    await expect(page.locator("[data-copy-status]")).toContainText(/copied|Clipboard unavailable/i);
    await revealAll(page);
    await expect.poll(() => page.locator(".gallery-item img").evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 100))).toBe(true);
    if (testInfo.project.name === "desktop") {
      await expect.poll(() => page.locator(".world-hero .wh-video").evaluate((v) => !v.paused && v.readyState >= 2), { timeout: 9000 }).toBe(true);
    }
    await noHorizontalOverflow(page);
    expect(external, "external requests from file://: " + external.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("file:// Burundi CV print button and print-only A4 view work without a server", async ({ page }) => {
    const errors = track(page);
    const external = watchExternal(page);
    await page.goto(fileUrl("worlds/burundi.html"), { waitUntil: "load" });
    await page.waitForTimeout(700);
    await expect(page.locator("#cv")).toContainText("Pearson BTEC Level 4 HNC / HTQ in General Engineering");
    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
    await page.locator("[data-print-cv]").click();
    await expect.poll(() => page.evaluate(() => window.__printCalls)).toBe(1);
    await page.emulateMedia({ media: "print" });
    await page.waitForTimeout(250);
    expect(await page.locator("#cv").evaluate((el) => getComputedStyle(el).display)).toBe("block");
    expect(await page.locator(".world-hero").evaluate((el) => getComputedStyle(el).display)).toBe("none");
    expect(await page.locator(".world-pager").evaluate((el) => getComputedStyle(el).display)).toBe("none");
    await page.emulateMedia({ media: "screen" });
    expect(external, "external requests from file://: " + external.join(", ")).toEqual([]);
    assertClean(errors);
  });
});
