import { test, expect } from "@playwright/test";
import { track, assertClean, gotoWorld, ensureScore, musicState, noHorizontalOverflow, revealAll, scrollAndSettle } from "./helpers.mjs";

const INFO = {
  burundi: { h1: "Begin where the route begins", artist: "Poyo Niko", theme: "burundi", galleries: 4, heroVideo: true },
  india: { h1: "Signals that read the room", artist: "Divine Rhythms Ai3", theme: "india", galleries: 5, heroVideo: true },
  dubai: { h1: "Systems before spectacle", artist: "Vagrant Verse Licensing", theme: "dubai", galleries: 4, heroVideo: true },
  ethiopia: { h1: "Small software, deliberately built", artist: "Derash Commission Agent", theme: "ethiopia", galleries: 4, heroVideo: false },
  london: { h1: "Quiet precision, moving parts", artist: "NOAVRATONE", theme: "london", galleries: 5, heroVideo: false }
};

async function shared(page, id, testInfo) {
  const info = INFO[id];
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toContainText(info.h1);
  await expect(page.locator("[data-sound-toggle]")).toHaveCount(0);
  await expect(page.locator("[data-score-indicator]").first()).toBeVisible();
  await expect(page.locator(".world-hero--real")).toHaveCount(1);
  await expect(page.locator(".wh-photo.is-current")).toHaveCount(1);
  expect(await page.locator(".wh-photo.is-current").evaluate((i) => i.complete && i.naturalWidth > 100)).toBe(true);
  await expect(page.locator(".hero-photo-credit")).toContainText(/CC|Public domain|YouTube/i);
  await expect(page.locator(".hero-photo-credit")).toContainText(/Wikimedia|YouTube/);
  await expect(page.locator(".gallery-item")).toHaveCount(info.galleries);
  await expect(page.locator(".gallery-note")).toHaveCount(1);
  await expect(page.locator(".pf-credit-section")).toHaveCount(1);
  await expect(page.locator(".pf-credit-card")).toHaveCount(3);
  const full = await page.locator("[data-track-full]").textContent();
  expect(full).toContain(info.artist);
  expect(full).toContain("Used from YouTube by owner direction");
  await expect(page.locator(".pf-credit-card a[href*='youtube.com']").first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Gitega");
  await expect(page.locator(".pager-step")).toHaveCount(2);
  await expect(page.locator(".world-rail a")).toHaveCount(5);
  await noHorizontalOverflow(page);
}

async function videoChecks(page, id, testInfo) {
  const info = INFO[id];
  const hero = page.locator(".world-hero .wh-video");
  if (info.heroVideo) {
    await expect(hero).toHaveCount(1);
    if (testInfo.project.name === "desktop") {
      await expect.poll(() => hero.evaluate((v) => !v.paused && v.readyState >= 2), { timeout: 9000 }).toBe(true);
      expect(await hero.evaluate((v) => v.muted)).toBe(true);
    } else {
      expect(await hero.evaluate((v) => v.paused)).toBe(true);
    }
  }
  const gv = page.locator(".gallery-video .wh-video");
  if (await gv.count()) {
    await page.locator(".gallery-video").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    if (testInfo.project.name === "desktop") await expect.poll(() => gv.first().evaluate((v) => !v.paused && v.readyState >= 2), { timeout: 9000 }).toBe(true);
  }
}

test.describe("Portfolio worlds — About/CV and the four projects", () => {
  test("Burundi = About me + CV: Nyanza-Lac home, printable CV, no Gitega, gallery + lake film + Iwacu", async ({ page }, testInfo) => {
    const errors = track(page);
    await gotoWorld(page, "burundi");
    await shared(page, "burundi", testInfo);
    await expect(page.locator("#about")).toContainText("Home is Nyanza-Lac.");
    await expect(page.locator(".pf-home-pill")).toContainText("Nyanza-Lac");
    await expect(page.locator("blockquote.pf-bio")).toContainText("Living from Burundi to India, Dubai, and London");
    await expect(page.locator(".pf-principle")).toHaveCount(3);
    await expect(page.locator("#cv .pf-cv-sheet")).toBeVisible();
    await expect(page.locator(".pf-cv-sheet")).toContainText("Pearson BTEC Level 4 HNC / HTQ in General Engineering");
    await expect(page.locator(".pf-cv-sheet")).toContainText("UK Engineering Degree Apprenticeship");
    await expect(page.locator(".pf-cv-sheet")).toContainText("github.com/2GHYT");
    await expect(page.locator(".pf-cv-builds li")).toHaveCount(4);
    await expect(page.locator('.pf-cv-builds a[href="india.html#work"]')).toHaveCount(1);
    await expect(page.locator('.pf-cv-builds a[href="dubai.html#work"]')).toHaveCount(1);
    await expect(page.locator('.pf-cv-builds a[href="ethiopia.html#work"]')).toHaveCount(1);
    await expect(page.locator('.pf-cv-builds a[href="london.html#work"]')).toHaveCount(1);
    await expect(page.locator("#cv")).toContainText("Placeholder");
    await expect(page.locator(".world-lead")).toContainText("Nyanza-Lac");
    await expect(page.locator(".pf-cta-band")).toContainText("Now based in London");

    // print button + print-only CV
    await page.evaluate(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
    await page.locator("[data-print-cv]").click();
    await expect.poll(() => page.evaluate(() => window.__printCalls)).toBe(1);
    await page.emulateMedia({ media: "print" });
    await page.waitForTimeout(250);
    const print = await page.evaluate(() => ({
      cv: getComputedStyle(document.querySelector("#cv")).display,
      about: getComputedStyle(document.querySelector("#about")).display,
      hero: getComputedStyle(document.querySelector(".world-hero")).display,
      gallery: getComputedStyle(document.querySelector("#gallery")).display,
      footer: getComputedStyle(document.querySelector(".moon-footer")).display,
      toolbar: getComputedStyle(document.querySelector(".pf-cv-top")).display
    }));
    expect(print.cv).toBe("block");
    expect(print.about).toBe("none");
    expect(print.hero).toBe("none");
    expect(print.gallery).toBe("none");
    expect(print.footer).toBe("none");
    expect(print.toolbar).toBe("none");
    await page.emulateMedia({ media: "screen" });

    const pre = await musicState(page);
    if (!pre.playing) await expect(page.locator("[data-music-nudge]")).toBeVisible();
    await ensureScore(page, "world");
    const m = await musicState(page);
    expect(m.theme).toBe("burundi");
    expect(m.playing).toBe(true);
    expect(m.volume).toBeLessThanOrEqual(0.28);
    expect(m.volume).toBeGreaterThan(0.15);
    await expect(page.locator("[data-music-nudge]")).toBeHidden();
    await expect(page.locator(".hero-soundnote")).toContainText("Poyo Niko");
    await expect(page.locator(".hero-photo-credit")).toContainText("G_MzoSPMi08");

    await revealAll(page);
    await videoChecks(page, "burundi", testInfo);
    await expect.poll(() => page.locator(".gallery-item img").evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 100))).toBe(true);
    await noHorizontalOverflow(page);
    assertClean(errors);
  });

  test("India: embedded build inside the page — pinout table, code tabs + copy, four prototypes, hero & gallery video", async ({ page }, testInfo) => {
    const errors = track(page);
    await gotoWorld(page, "india");
    await shared(page, "india", testInfo);
    await expect(page.locator('a[href^="../projects/"], a[href^="projects/"]')).toHaveCount(0);
    await expect(page.locator("#work")).toContainText("Ultrasonic proximity");
    await expect(page.locator("#pinout tbody tr")).toHaveCount(6);
    await expect(page.locator("#pinout")).toContainText("30 cm and 60 cm");
    await expect(page.locator("#flow .pf-step")).toHaveCount(4);
    await expect(page.locator(".pf-proto")).toHaveCount(4);
    await expect(page.locator("[data-code-viewer]")).toHaveCount(1);
    const tabs = page.locator("[data-code-tab]");
    await expect(tabs).toHaveCount(3);
    await expect(page.locator("#panel-sketch")).toBeVisible();
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "false");
    await expect(page.locator("#panel-pins")).toBeVisible();
    await expect(page.locator("#panel-sketch")).toBeHidden();
    await page.locator("[data-copy-code]").click();
    await expect(page.locator("[data-copy-status]")).toContainText(/copied|Clipboard unavailable/i);
    await page.locator("#flow").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await expect(page.locator(".hero-photo-credit")).toContainText("35npVaFGHMY");
    await ensureScore(page, "world");
    const m = await musicState(page);
    expect(m.theme).toBe("india");
    expect(m.volume).toBeLessThanOrEqual(0.28);
    await expect(page.locator(".hero-soundnote")).toContainText("Divine Rhythms Ai3");
    await revealAll(page);
    await videoChecks(page, "india", testInfo);
    await expect.poll(() => page.locator(".gallery-item img").evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 100))).toBe(true);
    await noHorizontalOverflow(page);
    assertClean(errors);
  });

  test("UAE: self-balancing cup-carrier systems concept — architecture table, TBD honesty, skyline film + Oud", async ({ page }, testInfo) => {
    const errors = track(page);
    await gotoWorld(page, "dubai");
    await shared(page, "dubai", testInfo);
    await expect(page.locator("h1")).toContainText("Systems before spectacle");
    await expect(page.locator("body")).toContainText("United Arab Emirates");
    await expect(page.locator("#work")).toContainText("Self-balancing");
    await expect(page.locator("#architecture tbody tr")).toHaveCount(5);
    await expect(page.locator("#architecture")).toContainText("Sensing & control");
    await expect(page.locator("#architecture")).toContainText("TBD");
    await expect(page.locator("#next")).toContainText("3D viewer slot");
    await expect(page.locator("#next")).toContainText("FreeCAD export pending");
    await expect(page.locator("#work")).toContainText("No measured performance");
    await expect(page.locator("#next a[href='london.html#work']")).toHaveCount(1);
    await ensureScore(page, "world");
    const m = await musicState(page);
    expect(m.theme).toBe("dubai");
    expect(m.volume).toBeLessThanOrEqual(0.28);
    await expect(page.locator(".hero-soundnote")).toContainText("Vagrant Verse Licensing");
    await revealAll(page);
    await videoChecks(page, "dubai", testInfo);
    await expect.poll(() => page.locator(".gallery-item img").evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 100))).toBe(true);
    await noHorizontalOverflow(page);
    assertClean(errors);
  });

  test("Ethiopia: software study in two tracks — Python CLI, Godot 2D, copyable code, coffee film + Beset", async ({ page }, testInfo) => {
    const errors = track(page);
    await gotoWorld(page, "ethiopia");
    await shared(page, "ethiopia", testInfo);
    await expect(page.locator("h1")).toContainText("Small software, deliberately built");
    await expect(page.locator("#python")).toContainText("Boring commands, clean seams");
    await expect(page.locator("#godot")).toContainText("Movement as a system");
    await expect(page.locator("[data-code-viewer]")).toHaveCount(2);
    await expect(page.locator("[data-code-tab]")).toHaveCount(4);
    await expect(page.locator("[data-code-viewer]").first()).toContainText("inventory.py");
    await expect(page.locator("[data-code-viewer]").nth(1)).toContainText("player.gd");
    await expect(page.locator("#python .pf-step")).toHaveCount(3);
    await expect(page.locator("#next")).toContainText("Show the work");
    await expect(page.locator("#next")).toContainText("Draft links — none live yet");
    await expect(page.locator("#work")).toContainText("Study in progress");
    await expect(page.locator("#work")).not.toContainText("projects/");
    await ensureScore(page, "world");
    const m = await musicState(page);
    expect(m.theme).toBe("ethiopia");
    expect(m.volume).toBeLessThanOrEqual(0.28);
    await expect(page.locator(".hero-soundnote")).toContainText("Derash Commission Agent");
    await revealAll(page);
    await videoChecks(page, "ethiopia", testInfo);
    await expect.poll(() => page.locator(".gallery-item img").evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 100))).toBe(true);
    await noHorizontalOverflow(page);
    assertClean(errors);
  });

  test("UK / London: now based here — Unit 4004 inside the page with BOM, plates and the interactive schematic demo; British countryside score", async ({ page }, testInfo) => {
    const errors = track(page);
    await gotoWorld(page, "london");
    await shared(page, "london", testInfo);
    await expect(page.locator("h1")).toContainText("Quiet precision, moving parts");
    await expect(page.locator(".world-lead")).toContainText("I’m based in London now");
    await expect(page.locator(".world-facts")).toContainText("London, UK");
    await expect(page.locator("#work")).toContainText("Unit 4004");
    await expect(page.locator("#rig .pf-lead")).toHaveCount(3);
    await expect(page.locator("#plates .pf-plate")).toHaveCount(3);
    await expect(page.locator("#specs tbody tr")).toHaveCount(6);
    await expect(page.locator("#specs")).toContainText("300 mm × 200 mm");
    await expect(page.locator("#specs")).toContainText("Samsung Galaxy A25");
    await expect(page.locator("#specs")).toContainText("Draft BOM");
    await expect(page.locator("#demo")).toContainText("Interactive Schematic Demo — not lab data");
    await expect(page.locator("[data-capsule-sim]")).toBeVisible();
    await ensureScore(page, "world");
    const m = await musicState(page);
    expect(m.theme).toBe("london");
    expect(m.volume).toBeLessThanOrEqual(0.28);
    await expect(page.locator(".hero-soundnote")).toContainText("NOAVRATONE");

    await page.locator("#demo").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await expect(page.locator(".sim__controls [data-sim-action]")).toHaveCount(4);
    await page.locator('[data-sim-action="good"]').click();
    await expect.poll(async () => (await page.locator('[data-sim-count="good"]').textContent()).trim(), { timeout: 8000 }).toBe("1");
    await expect(page.locator("[data-sim-status]")).toContainText("simulation only");
    await page.locator('[data-sim-action="reset"]').click();
    await expect.poll(async () => (await page.locator('[data-sim-count="total"]').textContent()).trim()).toBe("0");
    await page.locator('[data-sim-action="auto"]').click();
    await expect.poll(async () => (await page.locator('[data-sim-count="total"]').textContent()).trim(), { timeout: 25000 }).toBe("5");
    await expect.poll(async () => (await page.locator("[data-sim-status]").textContent()) || "", { timeout: 25000 }).toMatch(/Auto-run (5 \/ 5|complete — 5)/);
    await page.locator('[data-sim-action="reset"]').click();

    await revealAll(page);
    await videoChecks(page, "london", testInfo);
    await expect.poll(() => page.locator(".gallery-item img").evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 100))).toBe(true);
    await noHorizontalOverflow(page);
    assertClean(errors);
  });
});
