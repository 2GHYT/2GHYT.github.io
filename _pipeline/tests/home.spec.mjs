import { test, expect } from "@playwright/test";
import { track, assertClean, gotoEntry, gotoEntryLive, waitEntryReady, noHorizontalOverflow, ensureScore, musicState, zoomInto, backToEntry, scrollAndSettle } from "./helpers.mjs";

test.describe("Globe-first entry — zoom, revolve, portal and quiet score", () => {
  test("entry: space + central 3D globe, no moon/fisher/rod; auto-rotates, pauses on hover; drag, wheel, buttons, pan, double-click and keyboard move it", async ({ page }) => {
    const errors = track(page);
    await gotoEntryLive(page);
    await expect(page.locator("[data-overture]")).toHaveCount(0);
    await expect(page.locator("[data-cast]")).toHaveCount(0);
    await expect(page.locator("[data-line]")).toHaveCount(0);
    await expect(page.locator(".odyssey__moon")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("Enter the night");
    await expect(page.locator("body")).not.toContainText("Enter quietly");
    await expect(page.locator("h1")).toHaveText(/The Moonlit\s*Route\./);
    await expect(page.locator("[data-shore]")).toHaveCount(5);
    await expect(page.locator(".entry-shore__name")).toHaveText(["Burundi", "India", "UAE", "Ethiopia", "UK"]);
    await expect(page.locator("[data-entry-start]")).toBeVisible();
    await expect(page.locator(".entry__title")).toBeVisible();

    const s0 = await page.evaluate(() => window.AtlasMap.getState());
    expect(s0.renderer).toBe("webgl");
    expect(s0.zoomRange[1]).toBeGreaterThanOrEqual(3.5);
    const gbox = await page.locator("[data-map-stage]").boundingBox();
    const vp = page.viewportSize();
    expect(gbox.width).toBeGreaterThan(vp.width < 500 ? 240 : 300);
    // Horizontally centred on any viewport; vertically centred on desktop, below the intro on phones.
    expect(Math.abs(gbox.x + gbox.width / 2 - vp.width / 2)).toBeLessThan(40);
    if (vp.width >= 1000) expect(Math.abs(gbox.y + gbox.height / 2 - vp.height / 2)).toBeLessThan(90);
    else { expect(gbox.y).toBeGreaterThan(200); expect(gbox.y + gbox.height).toBeLessThan(vp.height); }

    await page.waitForTimeout(900);
    const s1 = await page.evaluate(() => window.AtlasMap.getState());
    expect(s1.lon).not.toBe(s0.lon);

    const cx = gbox.x + gbox.width / 2;
    const cy = gbox.y + gbox.height / 2;
    await page.mouse.move(cx, cy);
    await page.waitForTimeout(350);
    const paused = await page.evaluate(() => window.AtlasMap.getState());
    expect(paused.autoRotatePaused).toBe("pointer");
    const lonPaused = paused.lon;
    await page.waitForTimeout(450);
    expect(Math.abs((await page.evaluate(() => window.AtlasMap.getState().lon)) - lonPaused)).toBeLessThan(0.06);
    await page.mouse.move(24, 500);
    await page.evaluate(() => window.AtlasMap._instance.setAutoRotate(false));
    await page.waitForTimeout(220);

    // drag revolves the globe
    const a = await page.evaluate(() => window.AtlasMap.getState());
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 55, cy + 22, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(650);
    const b = await page.evaluate(() => window.AtlasMap.getState());
    expect(Math.abs(b.lon - a.lon) + Math.abs(b.lat - a.lat)).toBeGreaterThan(0.3);
    expect(await page.evaluate(() => window.Odyssey.getState().portalOpen)).toBe(false);

    // Shift+drag pans the view centre (Google-Earth-style)
    const pan0 = await page.evaluate(() => window.AtlasMap.getState());
    await page.keyboard.down("Shift");
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx - 40, cy - 24, { steps: 10 });
    await page.mouse.up();
    await page.keyboard.up("Shift");
    await page.waitForTimeout(600);
    const pan1 = await page.evaluate(() => window.AtlasMap.getState());
    expect(Math.abs(pan1.lon - pan0.lon) + Math.abs(pan1.lat - pan0.lat)).toBeGreaterThan(0.2);

    // wheel zooms much deeper than the old 1.33 cap
    await page.mouse.move(cx, cy);
    await page.mouse.wheel(0, -600);
    await page.waitForTimeout(450);
    const z1 = await page.evaluate(() => window.AtlasMap.getState());
    expect(z1.zoom).toBeGreaterThan(1.25);
    await page.locator('[data-map-zoom="in"]').click();
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom).toBeGreaterThan(z1.zoom);
    await page.locator("[data-map-reset]").click();
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom, { timeout: 5000 }).toBeLessThan(1.06);

    // double-click zoom
    const z2 = (await page.evaluate(() => window.AtlasMap.getState())).zoom;
    await page.mouse.dblclick(cx, cy);
    await page.waitForTimeout(950);
    expect((await page.evaluate(() => window.AtlasMap.getState())).zoom).toBeGreaterThan(z2 + 0.2);
    await page.locator("[data-map-reset]").click();
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom, { timeout: 5000 }).toBeLessThan(1.06);

    // keyboard revolve + Home reset on the focused stage
    await page.locator("[data-map-stage]").focus();
    const k0 = await page.evaluate(() => window.AtlasMap.getState());
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(200);
    expect((await page.evaluate(() => window.AtlasMap.getState())).lon).not.toBe(k0.lon);
    await page.keyboard.press("Home");
    await expect.poll(async () => Math.abs((await page.evaluate(() => window.AtlasMap.getState())).lon - 20), { timeout: 5000 }).toBeLessThan(2);
    expect(await page.evaluate(() => window.Odyssey.getState().portalOpen)).toBe(false);
    await expect(page).toHaveURL(/\/index\.html$/);
    assertClean(errors);
  });

  test("choose a shore → fly-in zoom, cloud rush, land reveal → India opens with the score playing; Back restores the globe", async ({ page }, testInfo) => {
    const errors = track(page);
    await gotoEntry(page);
    await ensureScore(page, "entry");
    expect((await musicState(page)).theme).toBe("moon");
    expect((await musicState(page)).volume).toBeLessThanOrEqual(0.28);

    await page.evaluate(() => {
      window.__entryRec = { phases: [], maxZoom: 0, themes: [] };
      setInterval(() => {
        const z = document.querySelector("[data-entry-zoom]");
        const phase = z && !z.hidden ? z.dataset.phase : null;
        if (phase && window.__entryRec.phases[window.__entryRec.phases.length - 1] !== phase) window.__entryRec.phases.push(phase);
        const s = window.AtlasMap.getState();
        if (s.zoom > window.__entryRec.maxZoom) window.__entryRec.maxZoom = s.zoom;
        const m = window.MoonlitMusic.getState();
        if (window.__entryRec.themes[window.__entryRec.themes.length - 1] !== m.theme) window.__entryRec.themes.push(m.theme);
      }, 45);
    });
    await page.locator('[data-shore="india"]').click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zooming)).toBe(true);
    await expect(page.locator("[data-entry-zoom]")).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.MoonlitMusic.getState().playing), { timeout: 5000 }).toBe(true);
    await expect.poll(async () => (await musicState(page)).theme, { timeout: 4000 }).toBe("india");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Signals that read the room");
    await expect(page).toHaveURL(/\/worlds\/india\.html$/);
    await expect(page.locator("[data-entry-zoom]")).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zooming)).toBe(false);

    const rec = await page.evaluate(() => window.__entryRec);
    expect(rec.phases).toEqual(expect.arrayContaining(["dive", "clouds", "land"]));
    expect(rec.maxZoom).toBeGreaterThan(2.4);
    expect(rec.themes).toContain("india");
    const m = await musicState(page);
    expect(m.playing).toBe(true);
    expect(m.theme).toBe("india");
    expect(m.volume).toBeLessThanOrEqual(0.28);
    expect(m.volume).toBeGreaterThan(0.15);
    expect(m.currentTime).toBeGreaterThan(0.4);
    await expect(frame.locator(".wh-photo.is-current")).toHaveAttribute("src", /india-delhi-hero\.webp/);
    if (testInfo.project.name === "mobile") {
      // Phones deliberately keep video paused and show the poster photograph.
      await expect.poll(() => frame.locator(".wh-video").first().evaluate((v) => v.paused), { timeout: 8000 }).toBe(true);
    } else {
      await expect.poll(() => frame.locator(".wh-video").first().evaluate((v) => !v.paused && v.readyState >= 2), { timeout: 8000 }).toBe(true);
    }

    await backToEntry(page);
    await expect.poll(() => page.evaluate(() => ({ portal: window.Odyssey.getState().portalOpen, zooming: window.Odyssey.getState().zooming, sel: window.Odyssey.getState().selected }))).toEqual({ portal: false, zooming: false, sel: "india" });
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom).toBeLessThan(1.06);
    await expect(page).toHaveURL(/\/index\.html$/);
    expect((await musicState(page)).playing).toBe(true);
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-shore"))).toBe("india");
    await expect(page.locator("[data-entry-zoom]")).toBeHidden();
    assertClean(errors);
  });

  test("Start at home, keyboard 1–5 and pin clicks zoom in; Escape cancels a zoom and restores focus + the globe", async ({ page }) => {
    const errors = track(page);
    await gotoEntry(page);
    await page.locator("[data-entry-start]").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zoomingId)).toBe("burundi");
    const frame = page.frameLocator("[data-world-frame]");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    await expect(frame.locator("h1")).toContainText("Begin where the route begins");
    await expect(page).toHaveURL(/\/worlds\/burundi\.html$/);
    await expect.poll(async () => (await musicState(page)).theme).toBe("burundi");
    expect((await musicState(page)).playing).toBe(true);
    await backToEntry(page);
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await expect.poll(async () => (await musicState(page)).theme).toBe("burundi");

    // keyboard starts a zoom — Escape cancels before the portal opens
    await page.keyboard.press("5");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zoomingId)).toBe("london");
    await page.waitForTimeout(180);
    await expect(page.locator("[data-entry-zoom]")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.hasAttribute("data-zoom-cancel"))).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zooming)).toBe(false);
    await expect(page.locator("[data-entry-zoom]")).toBeHidden();
    expect(await page.evaluate(() => window.Odyssey.getState().portalOpen)).toBe(false);
    await expect(page).toHaveURL(/\/index\.html$/);
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom).toBeLessThan(1.06);
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-shore"))).toBe("london");
    await expect(page.locator('[data-shore="london"]')).toBeEnabled();

    // pin click path (engine handles pin clicks). Pause the re-enabled spin first.
    await page.evaluate(() => window.AtlasMap._instance.setAutoRotate(false));
    await page.waitForTimeout(450);
    await page.locator('[data-globe-pin="india"]').click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zoomingId)).toBe("india");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    await expect(frame.locator("h1")).toContainText("Signals that read the room");
    await expect(page).toHaveURL(/\/worlds\/india\.html$/);
    assertClean(errors);
  });

  test("project ledger filters work; opening a project, a palette result, a CV result and a world card all zoom to the right world section", async ({ page }) => {
    const errors = track(page);
    await gotoEntry(page);
    await page.locator("#work").scrollIntoViewIfNeeded();
    await expect(page.locator(".project-card")).toHaveCount(4);
    await expect(page.locator(".project-card__title")).toHaveText([
      "Ultrasonic Proximity Traffic Light",
      "Self-Balancing Cup-Carrier — systems concept",
      "Python OOP CLI Tools & Godot 2D Platformer",
      "Unit 4004 — AI-Driven Quality Control & Sorting System"
    ]);
    await expect(page.locator(".project-card__link").first()).toHaveAttribute("href", /worlds\/india\.html#work/);
    const cases = [["mechatronics", 3], ["embedded", 2], ["systems", 1], ["software", 2], ["all", 4]];
    for (const [id, count] of cases) {
      await page.locator('[data-filter="' + id + '"]').click();
      await expect(page.locator('[data-filter="' + id + '"]')).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".project-card:not([hidden])")).toHaveCount(count);
      await expect(page.locator("[data-index-count]")).toHaveText(String(count).padStart(2, "0") + (count === 1 ? " project" : " projects"));
    }
    await page.locator('[data-filter="all"]').click();
    await page.locator(".project-card__link").first().click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zoomingId)).toBe("india");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Signals that read the room");
    await expect(page).toHaveURL(/\/worlds\/india\.html#work$/);
    await expect.poll(() => frame.locator("#work").evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 230)).toBe(true);
    await backToEntry(page);

    // palette: Unit 4004 → UK work section
    await page.keyboard.press("Control+k");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().paletteOpen)).toBe(true);
    await page.locator("[data-palette-input]").fill("unit 4004");
    await expect(page.locator(".qj-item").first()).toContainText("Unit 4004");
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    await expect(frame.locator("h1")).toContainText("Quiet precision");
    await expect(page).toHaveURL(/\/worlds\/london\.html#work$/);
    await expect.poll(() => frame.locator("#work").evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 230)).toBe(true);
    await backToEntry(page);

    // palette: printable CV → Burundi CV
    await page.keyboard.press("Control+k");
    await page.locator("[data-palette-input]").fill("printable cv");
    await expect(page.locator(".qj-item").first()).toContainText("Printable CV");
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    await expect(frame.locator("h1")).toContainText("Begin where the route begins");
    await expect(page).toHaveURL(/\/worlds\/burundi\.html#cv$/);
    await expect.poll(() => frame.locator("#cv").evaluate((el) => Math.abs(el.getBoundingClientRect().top) < 260)).toBe(true);
    await expect(frame.locator("[data-print-cv]")).toBeVisible();
    await backToEntry(page);

    // a world card lower on the page also zooms through the portal
    await page.locator(".shore-card--ethiopia .shore-card__link").scrollIntoViewIfNeeded();
    await page.locator(".shore-card--ethiopia .shore-card__link").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    await expect(frame.locator("h1")).toContainText("Small software");
    await expect(page).toHaveURL(/\/worlds\/ethiopia\.html$/);
    assertClean(errors);
  });

  test("typing digits / C / K inside the palette never triggers a zoom or shortcut; Escape closes the palette first", async ({ page }) => {
    const errors = track(page);
    await gotoEntry(page);
    await page.keyboard.press("Control+k");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().paletteOpen)).toBe(true);
    await page.locator("[data-palette-input]").fill("c");
    await page.keyboard.press("3");
    await page.keyboard.press("c");
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.Odyssey.getState().zooming)).toBe(false);
    expect(await page.evaluate(() => window.Odyssey.getState().portalOpen)).toBe(false);
    await expect(page.locator("[data-palette-input]")).toHaveValue("c3c");
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().paletteOpen)).toBe(false);
    expect(await page.evaluate(() => window.Odyssey.getState().zooming)).toBe(false);
    await page.keyboard.press("2");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zoomingId)).toBe("india");
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zooming)).toBe(false);
    assertClean(errors);
  });

  test("mobile entry: centered globe + one-row dock fit 390 px with no overflow; tapping a shore zooms and Back returns", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "mobile-only layout assertion");
    const errors = track(page);
    await gotoEntry(page);
    await noHorizontalOverflow(page);
    const geom = await page.evaluate(() => {
      const b = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; };
      const list = document.querySelector(".entry__shores");
      return { globe: b(".entry__globe"), dock: b(".entry__dock"), intro: b(".entry__intro"), stage: b("[data-map-stage]"), listClient: list.clientWidth, listScroll: list.scrollWidth, count: document.querySelectorAll("[data-shore]").length, innerW: innerWidth, innerH: innerHeight };
    });
    expect(geom.globe.w).toBeGreaterThan(250);
    expect(geom.stage.x).toBeGreaterThanOrEqual(0);
    expect(geom.stage.right).toBeLessThanOrEqual(391);
    expect(geom.globe.y).toBeGreaterThan(geom.intro.bottom - 25);
    expect(geom.dock.x).toBeGreaterThanOrEqual(0);
    expect(geom.dock.right).toBeLessThanOrEqual(391);
    expect(geom.dock.bottom).toBeLessThanOrEqual(844 + 1);
    expect(geom.count).toBe(5);
    expect(geom.listScroll).toBeGreaterThanOrEqual(geom.listClient);
    await expect(page.locator(".entry__title")).toBeVisible();
    await page.locator('[data-shore="india"]').tap();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Signals that read the room");
    await noHorizontalOverflow(page);
    await backToEntry(page);
    await noHorizontalOverflow(page);
    assertClean(errors);
  });

  test("reduced motion: no auto-spin or entrance animation; choosing a shore goes straight to the page and Back still restores the globe", async ({ page }) => {
    const errors = track(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/index.html", { waitUntil: "load" });
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 20000 });
    await expect(page.locator("html")).toHaveClass(/reduce-motion/);
    await page.waitForTimeout(450);
    const s = await page.evaluate(() => window.AtlasMap.getState());
    expect(s.autoRotate).toBe(false);
    const lon = s.lon;
    await page.waitForTimeout(650);
    expect(Math.abs((await page.evaluate(() => window.AtlasMap.getState().lon)) - lon)).toBeLessThan(0.05);
    await page.locator('[data-shore="dubai"]').click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 8000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Systems before spectacle");
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await expect.poll(async () => (await musicState(page)).theme).toBe("dubai");
    await expect(page.locator("[data-entry-zoom]")).toBeHidden();
    await backToEntry(page);
    expect(await page.evaluate(() => window.AtlasMap.getState().zoom)).toBeLessThan(1.06);
    assertClean(errors);
  });

  test("the score is always on and quiet: first touch starts Iwacu; Burundi keeps the same recording; no mute control; hidden tab keeps playing", async ({ page }) => {
    const errors = track(page);
    await gotoEntry(page);
    await expect(page.locator("[data-sound-toggle]")).toHaveCount(0);
    await expect(page.locator("[data-music-nudge]")).toBeHidden();
    const pre = await musicState(page);
    expect(pre.theme).toBe("moon");
    if (!pre.playing) expect(pre.blocked).toBe(true);
    const chip = page.locator("[data-score-indicator]").first();
    expect(await chip.evaluate((el) => el.tagName)).toBe("SPAN");

    await ensureScore(page, "entry");
    await expect.poll(() => page.evaluate(() => window.MoonlitMusic.getState().playing), { timeout: 7000 }).toBe(true);
    await page.waitForTimeout(900);
    const a = await musicState(page);
    expect(a.theme).toBe("moon");
    expect(a.volume).toBeLessThanOrEqual(0.28);
    expect(a.volume).toBeGreaterThan(0.15);
    await chip.click({ force: true });
    await page.waitForTimeout(250);
    expect((await musicState(page)).playing).toBe(true);

    const before = (await musicState(page)).currentTime;
    await page.locator('[data-shore="burundi"]').click();
    await page.waitForTimeout(600);
    const during = await musicState(page);
    expect(during.theme).toBe("burundi");
    expect(during.playing).toBe(true);
    expect(during.currentTime).toBeGreaterThan(before + 0.25);
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Begin where the route begins");

    const hidden = await page.evaluate(async () => {
      const a0 = window.MoonlitMusic.getState();
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((r) => setTimeout(r, 500));
      const b = window.MoonlitMusic.getState();
      Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((r) => setTimeout(r, 150));
      const c = window.MoonlitMusic.getState();
      return { playing0: a0.playing, playingHidden: b.playing, ct0: a0.currentTime, ctHidden: b.currentTime, playingAfter: c.playing, vol: b.volume };
    });
    expect(hidden.playing0).toBe(true);
    expect(hidden.playingHidden).toBe(true);
    expect(hidden.playingAfter).toBe(true);
    expect(hidden.ctHidden).toBeGreaterThan(hidden.ct0);
    expect(hidden.vol).toBeLessThanOrEqual(0.28);
    expect(await frame.locator("[data-sound-toggle]").count()).toBe(0);
    assertClean(errors);
  });
});
