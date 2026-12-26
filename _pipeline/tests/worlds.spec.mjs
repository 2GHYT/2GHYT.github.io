import { test, expect } from "@playwright/test";
import { track, assertClean, noHorizontalOverflow, scrollAndSettle, enableSound, revealAll } from "./helpers.mjs";

const ORDER = ["burundi", "india", "dubai", "london", "ethiopia"];
const PREV = { burundi: "ethiopia", india: "burundi", dubai: "india", london: "dubai", ethiopia: "london" };
const NEXT = { burundi: "india", india: "dubai", dubai: "london", london: "ethiopia", ethiopia: "burundi" };

async function openWorld(page, id) {
  await page.goto("/worlds/" + id + ".html", { waitUntil: "load" });
  await expect(page.locator("body")).toHaveAttribute("data-world", id);
  await expect(page.locator("h1")).toBeVisible();
  await page.waitForTimeout(650);
}

async function sharedChecks(page, id) {
  await expect(page.locator("body")).toHaveAttribute("data-sound", id);
  await expect(page.locator(".moon-header .moon-nav")).toBeVisible();
  await expect(page.locator(".moon-brand")).toHaveAttribute("href", "../index.html");
  await expect(page.locator(".world-pager .pager-home")).toHaveAttribute("href", "../index.html#worlds");
  await expect(page.locator('.world-pager .pager-step[href="' + PREV[id] + '.html"]')).toBeVisible();
  await expect(page.locator('.world-pager .pager-step[href="' + NEXT[id] + '.html"]')).toBeVisible();
  await expect.poll(() => page.locator(".wh-scene.is-current").count()).toBe(1);
  await expect.poll(() => page.locator("[data-place-tab]").count()).toBeGreaterThanOrEqual(2);
  expect(await page.locator(".world-rail a").count()).toBe(5);
  await expect(page.locator('.world-rail a[aria-current="page"]')).toHaveCount(1);
  await expect(page.locator(".world-about .wa-quote blockquote")).toContainText("Living from Burundi to India, Dubai, and London");
  await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().theme)).toBe(id);
  await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().enabled)).toBe(false);
  await expect(page.locator("[data-weather-set]")).toHaveCount(id === "london" ? 3 : 0);
  await noHorizontalOverflow(page);
}

async function soundRoundTrip(page) {
  await enableSound(page);
  await page.waitForTimeout(250);
  await page.locator(".moon-header [data-sound-toggle]").click();
  await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().enabled)).toBe(false);
  await page.waitForTimeout(400);
}

async function switchSecondPlace(page) {
  const tabs = page.locator("[data-place-tab]");
  const firstId = await tabs.nth(0).getAttribute("data-place-tab");
  const secondId = await tabs.nth(1).getAttribute("data-place-tab");
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("body")).toHaveAttribute("data-place", secondId);
  await expect(page.locator('[data-place-panel="' + secondId + '"]')).toBeVisible();
  await expect(page.locator('[data-place-panel="' + firstId + '"]')).toBeHidden();
  await expect(page.locator(".wh-scene.is-current")).toHaveCount(1);
  // Leave the second place active; tests that need the first can click it back.
}

test.describe("Worlds — shared architecture, places, sound and navigation", () => {
  test("Burundi: ingoma pads, place switch, world menu, CV link and audio", async ({ page }) => {
    const errors = track(page);
    await openWorld(page, "burundi");
    await sharedChecks(page, "burundi");
    await expect(page.locator("h1")).toContainText("Where every hill");
    await expect(page.locator(".world-script")).toContainText("Amahoro");
    await expect(page.locator(".culture-card")).toHaveCount(3);
    await expect(page.locator(".play-card--burundi [data-drum-pad]")).toHaveCount(4);

    // world menu opens, lists five, closes on Escape
    await page.locator(".world-menu summary").click();
    await expect(page.locator(".world-menu")).toHaveJSProperty("open", true);
    await expect(page.locator(".world-menu .wm-link")).toHaveCount(5);
    await page.keyboard.press("Escape");
    await expect(page.locator(".world-menu")).toHaveJSProperty("open", false);

    await switchSecondPlace(page);
    await soundRoundTrip(page);

    await scrollAndSettle(page, "[data-drum-widget]");
    await page.locator('[data-drum-pad="low"]').click();
    await expect(page.locator("[data-drum-status]")).toContainText("Low drum");
    await page.locator("[data-drum-loop]").click();
    await expect(page.locator("[data-drum-loop]")).toContainText("Stop the pattern");
    await expect(page.locator("[data-drum-loop]")).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(500);
    await page.locator("[data-drum-loop]").click();
    await expect(page.locator("[data-drum-loop]")).toContainText("Play the 12-pulse pattern");
    await expect(page.locator('[data-drum-loop]')).toHaveAttribute("aria-pressed", "false");

    await expect(page.locator('.world-about a[href="../about-burundi.html"]').first()).toBeVisible();
    await expect(page.locator('.world-pager .pager-step[href="ethiopia.html"]').first()).toBeVisible();
    await revealAll(page);
    await expect.poll(() => page.locator("[data-reveal]:not(.is-in)").count()).toBe(0);
    await expect(page.locator(".world-sources summary")).toBeVisible();
    assertClean(errors);
  });

  test("India: Delhi ↔ Jaipur scene switch, block-print wall and field notebook link", async ({ page }) => {
    const errors = track(page);
    await openWorld(page, "india");
    await sharedChecks(page, "india");
    await expect(page.locator("h1")).toContainText("Every street is");
    await expect(page.locator("[data-scene-place]")).toHaveCount(2);
    await expect(page.locator(".wh-scene.is-current")).toHaveAttribute("data-scene-place", "delhi");
    await switchSecondPlace(page);
    await expect(page.locator("body")).toHaveAttribute("data-place", "jaipur");
    await expect(page.locator(".wh-scene.is-current")).toHaveAttribute("data-scene-place", "jaipur");
    await expect(page.locator(".culture-card")).toHaveCount(3);
    await soundRoundTrip(page);

    await scrollAndSettle(page, "[data-print-widget]");
    const cells = page.locator(".print-cell");
    await expect(cells).toHaveCount(28);
    await expect(cells.nth(0)).toHaveAttribute("data-motif", "0");
    await page.locator('[data-print-colour="1"]').click();
    await expect(page.locator('[data-print-colour="1"]')).toHaveAttribute("aria-pressed", "true");
    await cells.nth(0).click();
    await expect(cells.nth(0)).toHaveAttribute("data-motif", "1");
    await expect(cells.nth(0)).toHaveAttribute("data-tone", "1");
    await expect.poll(() => cells.nth(0).locator("svg use").count()).toBe(1);
    await cells.nth(0).click();
    await expect(cells.nth(0)).toHaveAttribute("data-motif", "2");
    await page.locator("[data-print-clear]").click();
    await expect(page.locator('.print-cell:not([data-motif="0"])')).toHaveCount(0);
    await page.locator("[data-print-random]").click();
    expect(await page.locator('.print-cell:not([data-motif="0"])').count()).toBeGreaterThan(3);

    await expect(page.locator('.world-work a[href="../projects/india-chapter.html"]').first()).toBeVisible();
    await scrollAndSettle(page, "#work", 800);
    const plate = page.locator(".work-feature__media img");
    await expect(plate).toHaveJSProperty("complete", true);
    expect(await plate.evaluate((img) => img.naturalWidth)).toBeGreaterThan(200);
    await expect(page.locator(".world-sources")).toBeVisible();
    assertClean(errors);
  });

  test("Dubai: gahwa three-cup pour, Al Fahidi switch and concept notebook", async ({ page }) => {
    const errors = track(page);
    await openWorld(page, "dubai");
    await sharedChecks(page, "dubai");
    await expect(page.locator("h1")).toContainText("Where the desert");
    await expect(page.locator(".culture-card")).toHaveCount(3);
    await switchSecondPlace(page);
    await expect(page.locator("body")).toHaveAttribute("data-place", "fahidi");
    await soundRoundTrip(page);

    await scrollAndSettle(page, "[data-pour-widget]");
    const btn = page.locator("[data-pour-btn]");
    await btn.click();
    await expect(page.locator(".pour-cup.is-full")).toHaveCount(1);
    await expect(page.locator("[data-pour-round]")).toContainText("Cup one");
    await expect(btn).toHaveText("Pour the second cup");
    await btn.click();
    await expect(page.locator(".pour-cup.is-full")).toHaveCount(2);
    await btn.click();
    await expect(page.locator(".pour-cup.is-full")).toHaveCount(3);
    await expect(page.locator("[data-pour-round]")).toContainText("Cup three");
    await expect(btn).toHaveText("Refill the dallah");
    await btn.click();
    await expect(page.locator(".pour-cup.is-full")).toHaveCount(0);
    await expect(btn).toHaveText("Pour the first cup");

    await expect(page.locator('.world-work a[href="../projects/dubai-chapter.html"]').first()).toBeVisible();
    await expect(page.locator(".world-work")).toContainText("Concept template only");
    await revealAll(page);
    await expect.poll(() => page.locator("[data-reveal]:not(.is-in)").count()).toBe(0);
    assertClean(errors);
  });

  test("London: weather switch, Greenwich, roundel + capsule field notebook", async ({ page }) => {
    const errors = track(page);
    await openWorld(page, "london");
    await sharedChecks(page, "london");
    await expect(page.locator("h1")).toContainText("A city with");
    await expect(page.locator(".culture-card")).toHaveCount(3);
    await expect(page.locator(".hero-rain i")).toHaveCount(3);
    await expect(page.locator("body")).toHaveAttribute("data-weather", "drizzle");
    await expect(page.locator(".wh-scene.is-current")).toBeVisible();
    await expect(page.locator('.world-pager .pager-step[href="ethiopia.html"]').first()).toBeVisible();

    await switchSecondPlace(page);
    await soundRoundTrip(page);

    await scrollAndSettle(page, "[data-weather-widget]");
    await page.locator('[data-weather-set="downpour"]').click();
    await expect(page.locator("body")).toHaveAttribute("data-weather", "downpour");
    await expect(page.locator('[data-weather-set="downpour"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-weather-status]")).toContainText("Downpour");
    await page.locator('[data-weather-set="clear"]').click();
    await expect(page.locator("body")).toHaveAttribute("data-weather", "clear");
    await expect(page.locator("[data-weather-status]")).toContainText("Clearing");
    await page.locator('[data-weather-set="drizzle"]').click();
    await expect(page.locator("body")).toHaveAttribute("data-weather", "drizzle");

    await expect(page.locator('.world-work a[href="../projects/london-chapter.html"]').first()).toBeVisible();
    await expect(page.locator('.world-work a[href="../projects/london-chapter.html#demo"]').first()).toBeVisible();
    await expect(page.locator(".world-work")).toContainText("not lab data");
    await revealAll(page);
    await expect.poll(() => page.locator("[data-reveal]:not(.is-in)").count()).toBe(0);
    assertClean(errors);
  });

  test("Ethiopia: buna three rounds, Lalibela switch, open notebook and no fabricated project", async ({ page }) => {
    const errors = track(page);
    await openWorld(page, "ethiopia");
    await sharedChecks(page, "ethiopia");
    await expect(page.locator("h1")).toContainText("Thirteen months");
    await expect(page.locator(".world-script")).toContainText("ኢትዮጵያ");
    await expect(page.locator(".culture-card")).toHaveCount(4);
    await expect(page.locator("#work .work-feature__media")).toHaveCount(0);
    await expect(page.locator("#work")).toContainText("no engineering build pinned here yet");
    await switchSecondPlace(page);
    await expect(page.locator("body")).toHaveAttribute("data-place", "lalibela");
    await soundRoundTrip(page);

    await scrollAndSettle(page, "[data-pour-widget]");
    const btn = page.locator("[data-pour-btn]");
    await btn.click();
    await expect(page.locator(".pour-cup.is-full")).toHaveCount(1);
    await expect(page.locator("[data-pour-round]")).toContainText("Abol");
    await btn.click();
    await expect(page.locator(".pour-cup.is-full")).toHaveCount(2);
    await expect(page.locator("[data-pour-round]")).toContainText("Tona");
    await btn.click();
    await expect(page.locator(".pour-cup.is-full")).toHaveCount(3);
    await expect(page.locator("[data-pour-round]")).toContainText("Baraka");
    await expect(btn).toHaveText("Begin again");
    await expect(page.locator("[data-pour-status]")).toContainText(/baraka/i);

    expect(await page.locator(".work-board__links a").count()).toBe(4);
    await expect(page.locator('.world-work a[href="../index.html#work"]').first()).toBeVisible();
    await revealAll(page);
    await expect.poll(() => page.locator("[data-reveal]:not(.is-in)").count()).toBe(0);
    assertClean(errors);
  });
});
