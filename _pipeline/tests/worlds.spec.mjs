import { test, expect } from "@playwright/test";
import { track, assertClean, noHorizontalOverflow, scrollAndSettle, ensureScore, revealAll, musicState } from "./helpers.mjs";

const ORDER = ["burundi", "india", "dubai", "london", "ethiopia"];
const PREV = { burundi: "ethiopia", india: "burundi", dubai: "india", london: "dubai", ethiopia: "london" };
const NEXT = { burundi: "india", india: "dubai", dubai: "london", london: "ethiopia", ethiopia: "burundi" };
const META = {
  burundi: { h1: "Where every hill", photo: "burundi-hero", photoLicence: "CC BY-SA 4.0", tabs: ["nyanza-lac", "bujumbura"], gallery: 4, artist: "Thomas Ladonne", licence: "CC BY-SA 2.5", shortArtist: "Thomas Ladonne", shortLicence: "CC BY-SA 2.5", video: "hero" },
  india: { h1: "Every street is", photo: "india-delhi-hero", photoLicence: "CC BY-SA 4.0", tabs: ["delhi", "jaipur"], gallery: 4, artist: "Veena Kinhal", licence: "CC0 1.0", shortArtist: "Veena Kinhal", shortLicence: "CC0", video: "gallery" },
  dubai: { h1: "Where the desert", photo: "dubai-hero", photoLicence: "CC BY 2.0", tabs: ["dubai", "fahidi"], gallery: 4, artist: "Maya Alkateb", licence: "CC BY 3.0", shortArtist: "traditional Arabic ensemble", shortLicence: "CC BY 3.0", video: "hero" },
  london: { h1: "A city with", photo: "london-hero", photoLicence: "CC BY 3.0", tabs: ["thames", "greenwich"], gallery: 5, artist: "Gustav Holst", licence: "Public domain", shortArtist: "Holst", shortLicence: "Public domain", video: "gallery" },
  ethiopia: { h1: "Thirteen months", photo: "ethiopia-hero", photoLicence: "CC BY-SA 4.0", tabs: ["addis", "lalibela"], gallery: 4, artist: "Thomas Ladonne", licence: "CC BY-SA 2.5", shortArtist: "Thomas Ladonne", shortLicence: "CC BY-SA 2.5", video: "gallery" }
};

async function openWorld(page, id) {
  await page.goto("/worlds/" + id + ".html", { waitUntil: "load" });
  await expect(page.locator("body")).toHaveAttribute("data-world", id);
  await expect(page.locator("h1")).toContainText(META[id].h1);
  await page.waitForTimeout(500);
}

async function sharedWorld(page, id, testInfo) {
  const m = META[id];
  await expect(page.locator("[data-sound-toggle]")).toHaveCount(0);
  await expect(page.locator("[data-score-indicator]").first()).toBeVisible();
  await expect(page.locator("[data-track-credit]")).toContainText(m.shortArtist);
  await expect(page.locator("[data-track-credit]")).toContainText(m.shortLicence);
  await expect(page.locator(".world-pager .pager-home")).toHaveAttribute("href", "../index.html#worlds");
  await expect(page.locator('.world-pager .pager-step[href="' + PREV[id] + '.html"]')).toBeVisible();
  await expect(page.locator('.world-pager .pager-step[href="' + NEXT[id] + '.html"]')).toBeVisible();
  expect(await page.locator(".world-rail a").count()).toBe(5);
  await expect(page.locator('.world-rail a[aria-current="page"]')).toHaveCount(1);
  await expect(page.locator(".world-about .wa-quote blockquote")).toContainText("Living from Burundi to India, Dubai, and London");
  await expect.poll(() => page.evaluate(() => window.MoonlitMusic.getState().theme)).toBe(id);
  await expect(page.locator(".world-hero--real")).toHaveCount(1);
  await expect(page.locator(".wh-photo.is-current")).toHaveCount(1);
  await expect(page.locator(".wh-photo.is-current")).toHaveAttribute("src", new RegExp(m.photo + "\\.webp"));
  expect(await page.locator(".wh-photo.is-current").evaluate((i) => i.complete && i.naturalWidth > 100)).toBe(true);
  await expect(page.locator(".hero-photo-credit")).toHaveCount(1);
  await expect(page.locator(".hero-photo-credit")).toContainText(m.photoLicence);
  await expect(page.locator(".gallery-item")).toHaveCount(m.gallery);
  await expect(page.locator("[data-place-tab]")).toHaveCount(2);
  const credit = await page.locator("[data-track-full]").textContent();
  expect(credit).toContain(m.artist);
  expect(credit).toContain(m.licence);
  await expect(page.locator(".world-credit")).toHaveCount(1);
  await noHorizontalOverflow(page);
  await scrollAndSettle(page, "#gallery", 600);
  await revealAll(page);
  await expect.poll(() => page.locator(".gallery-item img").evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 100))).toBe(true);
  await noHorizontalOverflow(page);
  if (testInfo.project.name === "desktop") {
    if (m.video === "hero") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(800);
      await expect.poll(() => page.locator(".wh-video").first().evaluate((v) => !v.paused && v.readyState >= 2), { timeout: 8000 }).toBe(true);
    } else {
      await page.locator(".gallery-video").scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200);
      await expect.poll(() => page.locator(".gallery-video video").evaluate((v) => !v.paused && v.readyState >= 2), { timeout: 8000 }).toBe(true);
    }
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function switchToSecondPlace(page, id) {
  const tabs = page.locator("[data-place-tab]");
  const secondId = META[id].tabs[1];
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("body")).toHaveAttribute("data-place", secondId);
  await expect(page.locator('[data-place-panel="' + secondId + '"]')).toBeVisible();
  await expect(page.locator('[data-place-panel="' + META[id].tabs[0] + '"]')).toBeHidden();
  const img = page.locator('[data-place-panel="' + secondId + '"] img');
  await expect(img).toHaveJSProperty("complete", true);
  expect(await img.evaluate((i) => i.naturalWidth)).toBeGreaterThan(100);
  if (id === "india") {
    await page.waitForTimeout(1300);
    await expect(page.locator(".wh-photo.is-current")).toHaveCount(1);
    await expect(page.locator(".wh-photo.is-current")).toHaveAttribute("src", /india-jaipur-hero\.webp/);
  }
}

test.describe("The five worlds — real media, places, rituals, score and navigation", () => {
  test("Burundi — Nyanza-Lac home, Bujumbura second, ingoma pads, hero lake video and CV link", async ({ page }, testInfo) => {
    const errors = track(page);
    await openWorld(page, "burundi");
    await sharedWorld(page, "burundi", testInfo);
    await expect(page.locator("body")).toHaveAttribute("data-place", "nyanza-lac");
    await expect(page.locator('[data-place-tab="nyanza-lac"]')).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("body")).toContainText("Nyanza-Lac is home");
    await expect(page.locator("body")).not.toContainText("Gitega");
    await expect(page.locator(".culture-card")).toHaveCount(3);
    await expect(page.locator(".play-card--burundi [data-drum-pad]")).toHaveCount(4);

    await page.locator(".world-menu summary").click();
    await expect(page.locator(".world-menu")).toHaveJSProperty("open", true);
    await expect(page.locator(".world-menu .wm-link")).toHaveCount(5);
    await page.keyboard.press("Escape");
    await expect(page.locator(".world-menu")).toHaveJSProperty("open", false);

    await switchToSecondPlace(page, "burundi");
    await expect(page.locator(".place-panel.is-active")).toContainText("The city that looks out across the water.");
    await ensureScore(page);
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await expect(page.locator("[data-music-nudge]")).toBeHidden();

    await scrollAndSettle(page, "[data-drum-widget]", 800);
    await page.locator('[data-drum-pad="low"]').click();
    await expect(page.locator("[data-drum-status]")).toContainText("Low drum");
    await page.locator("[data-drum-loop]").click();
    await expect(page.locator("[data-drum-loop]")).toContainText("Stop the pattern");
    await expect(page.locator("[data-drum-loop]")).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(450);
    await page.locator("[data-drum-loop]").click();
    await expect(page.locator("[data-drum-loop]")).toContainText("Play the 12-pulse pattern");
    await expect(page.locator('.world-about a[href="../about-burundi.html"]').first()).toBeVisible();
    assertClean(errors);
  });

  test("India — Delhi ↔ Jaipur real-photo hero switch, block-print wall, field notebook link and gallery video", async ({ page }, testInfo) => {
    const errors = track(page);
    await openWorld(page, "india");
    await sharedWorld(page, "india", testInfo);
    await expect(page.locator(".wh-photo")).toHaveCount(2);
    await expect(page.locator('[data-place-tab="delhi"]')).toHaveAttribute("aria-selected", "true");
    await switchToSecondPlace(page, "india");
    await expect(page.locator("body")).toHaveAttribute("data-place", "jaipur");
    await expect(page.locator(".culture-card")).toHaveCount(3);
    await ensureScore(page);
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);

    await scrollAndSettle(page, "[data-print-widget]", 700);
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
    await scrollAndSettle(page, "#work", 700);
    const plate = page.locator(".work-feature__media img");
    await expect(plate).toHaveJSProperty("complete", true);
    expect(await plate.evaluate((img) => img.naturalWidth)).toBeGreaterThan(200);
    assertClean(errors);
  });

  test("Dubai — real skyline hero video, three-cup gahwa, Al Fahidi switch and concept notebook", async ({ page }, testInfo) => {
    const errors = track(page);
    await openWorld(page, "dubai");
    await sharedWorld(page, "dubai", testInfo);
    await expect(page.locator(".culture-card")).toHaveCount(3);
    await ensureScore(page);
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await switchToSecondPlace(page, "dubai");
    await expect(page.locator("body")).toHaveAttribute("data-place", "fahidi");
    await expect(page.locator(".place-panel.is-active")).toContainText("Al Fahidi");

    await scrollAndSettle(page, "[data-pour-widget]", 700);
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
    assertClean(errors);
  });

  test("London — weather switch, Greenwich, rain photo, five-frame gallery, river video and capsule links", async ({ page }, testInfo) => {
    const errors = track(page);
    await openWorld(page, "london");
    await sharedWorld(page, "london", testInfo);
    await expect(page.locator("h1")).toContainText("A city with");
    await expect(page.locator(".culture-card")).toHaveCount(3);
    await expect(page.locator(".hero-rain i")).toHaveCount(3);
    await expect(page.locator("body")).toHaveAttribute("data-weather", "drizzle");
    await expect(page.locator(".gallery-item--e")).toHaveCount(1);
    await expect(page.locator(".gallery-item--e figcaption")).toContainText("Ludgate Hill in the rain");
    await ensureScore(page);
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await switchToSecondPlace(page, "london");
    await expect(page.locator("body")).toHaveAttribute("data-place", "greenwich");

    await scrollAndSettle(page, "[data-weather-widget]", 700);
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
    assertClean(errors);
  });

  test("Ethiopia — buna three rounds, Lalibela switch, coffee-roast video, open notebook and no fabricated project", async ({ page }, testInfo) => {
    const errors = track(page);
    await openWorld(page, "ethiopia");
    await sharedWorld(page, "ethiopia", testInfo);
    await expect(page.locator("h1")).toContainText("Thirteen months");
    await expect(page.locator(".world-script")).toContainText("ኢትዮጵያ");
    await expect(page.locator(".culture-card")).toHaveCount(4);
    await expect(page.locator("#work .work-feature__media")).toHaveCount(0);
    await expect(page.locator("#work")).toContainText("no engineering build pinned here yet");
    await ensureScore(page);
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await switchToSecondPlace(page, "ethiopia");
    await expect(page.locator("body")).toHaveAttribute("data-place", "lalibela");

    await scrollAndSettle(page, "[data-pour-widget]", 700);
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
    await expect(page.locator(".gallery-video")).toContainText("Buna, over the coals.");

    expect(await page.locator(".work-board__links a").count()).toBe(4);
    await expect(page.locator('.world-work a[href="../index.html#work"]').first()).toBeVisible();
    assertClean(errors);
  });
});
