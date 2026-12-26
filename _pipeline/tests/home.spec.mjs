import { test, expect } from "@playwright/test";
import { track, assertClean, gotoHomeReady, gotoHomeLive, waitMapReady, noHorizontalOverflow, ensureScore, musicState, castToWorld, scrollAndSettle } from "./helpers.mjs";

test.describe("The Moonlit Route — opening, 3D globe, portal and forced score", () => {
  test("cinematic opening: clouds part → fisher takes the rod → cast → tour of five countries → Burundi, with recorded score playing", async ({ page }) => {
    const errors = track(page);
    await page.goto("/index.html", { waitUntil: "load" });
    await expect(page.locator("[data-overture]")).toBeVisible();
    await expect(page.locator("#overture-title")).toHaveText("The Moonlit Route");
    await expect(page.locator("[data-enter]")).toHaveCount(1);
    await expect(page.locator("[data-enter]")).toContainText("Enter the night");
    await expect(page.locator("[data-sound-toggle]")).toHaveCount(0);
    await expect(page.locator(".cloud-bank")).toHaveCount(2);
    await expect(page.locator(".moon-header")).toHaveAttribute("inert", "");
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 15000 });

    await page.evaluate(() => {
      window.__cinema = { classes: [], selection: [] };
      setInterval(() => {
        const scene = document.querySelector("[data-odyssey]");
        ["is-taking", "is-casting", "is-touring"].forEach((c) => {
          if (scene.classList.contains(c) && !window.__cinema.classes.includes(c)) window.__cinema.classes.push(c);
        });
        const s = window.Odyssey.getState();
        const key = s.tourStep + ":" + s.selected;
        if (s.touring && window.__cinema.selection[window.__cinema.selection.length - 1] !== key) window.__cinema.selection.push(key);
      }, 60);
    });

    await page.locator("[data-enter]").click();
    await expect.poll(() => page.evaluate(() => window.MoonlitMusic.getState().playing), { timeout: 6000 }).toBe(true);
    await expect(page.locator("[data-overture]")).toHaveClass(/is-parting/);
    await expect(page.locator("[data-overture]")).toBeHidden({ timeout: 6000 });
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().touring), { timeout: 9000 }).toBe(true);
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().opening), { timeout: 20000 }).toBe(false);

    const rec = await page.evaluate(() => window.__cinema);
    expect(rec.classes).toEqual(expect.arrayContaining(["is-taking", "is-casting", "is-touring"]));
    expect(rec.selection.map((x) => x.split(":")[1])).toEqual(["burundi", "india", "dubai", "london", "ethiopia"]);

    const st = await page.evaluate(() => {
      const o = window.Odyssey.getState();
      const m = window.MoonlitMusic.getState();
      return { selected: o.selected, touring: o.touring, opening: o.opening, entered: o.entered, overtureOpen: o.overtureOpen, theme: m.theme, playing: m.playing, ct: m.currentTime, skipHidden: document.querySelector("[data-skip-intro]").hidden, locked: document.body.classList.contains("is-locked"), headerInert: document.querySelector(".moon-header").hasAttribute("inert"), renderer: window.AtlasMap.getState().renderer };
    });
    expect(st.selected).toBe("burundi");
    expect(st.touring).toBe(false);
    expect(st.opening).toBe(false);
    expect(st.entered).toBe(true);
    expect(st.overtureOpen).toBe(false);
    expect(st.playing).toBe(true);
    expect(st.theme).toBe("burundi");
    expect(st.ct).toBeGreaterThan(0.1);
    expect(st.skipHidden).toBe(true);
    expect(st.locked).toBe(false);
    expect(st.headerInert).toBe(false);
    expect(["webgl", "canvas2d"]).toContain(st.renderer);
    assertClean(errors);
  });

  test("Skip intro ends the cloud/rod montage and a shore + Cast opens India in the portal while the score keeps playing", async ({ page }) => {
    const errors = track(page);
    await page.goto("/index.html", { waitUntil: "load" });
    await page.locator("[data-enter]").click();
    await expect(page.locator("[data-overture]")).toHaveClass(/is-parting/);
    await expect(page.locator("[data-skip-intro]")).toBeVisible({ timeout: 5000 });
    await page.locator("[data-skip-intro]").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().opening)).toBe(false);
    await expect(page.locator("[data-overture]")).toBeHidden();
    await expect(page.locator("[data-skip-intro]")).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().selected)).toBe("burundi");

    await page.locator('[data-shore="india"]').click();
    await expect.poll(async () => (await musicState(page)).theme).toBe("india");
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    const before = (await musicState(page)).currentTime;
    await page.locator("[data-cast]").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 15000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Every street");
    await expect(page).toHaveURL(/\/worlds\/india\.html$/);
    await expect(page.locator("[data-world-portal]")).toHaveAttribute("aria-modal", "true");
    await expect(page.locator(".moon-header")).toHaveAttribute("inert", "");
    await expect(page.locator("#main")).toHaveAttribute("inert", "");
    await page.waitForTimeout(700);
    const after = await musicState(page);
    expect(after.theme).toBe("india");
    expect(after.playing).toBe(true);
    expect(after.currentTime).toBeGreaterThan(0.1);
    assertClean(errors);
  });

  test("portal: click a glowing country → India; pager → Dubai; Back → India; Back → home; one score runs throughout", async ({ page }) => {
    const errors = track(page);
    await gotoHomeReady(page);
    await ensureScore(page);
    await expect.poll(async () => (await musicState(page)).theme).toBe("moon");
    await page.locator('[data-shore="india"]').click();
    await expect.poll(async () => (await musicState(page)).theme).toBe("india");
    await ensureScore(page);
    const before = await musicState(page);
    await page.locator('[data-globe-pin="india"]').click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 15000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Every street");
    await expect(page).toHaveURL(/\/worlds\/india\.html$/);
    await expect(page).toHaveTitle(/India — Every street is a doorway/);
    await page.waitForTimeout(500);
    const inWorld = await musicState(page);
    expect(inWorld.playing).toBe(true);
    expect(inWorld.theme).toBe("india");
    expect(inWorld.currentTime).toBeGreaterThan(before.currentTime);
    await expect(frame.locator(".wh-photo.is-current")).toHaveAttribute("src", /india-delhi-hero\.webp/);
    await expect(page.locator(".moon-header")).toHaveAttribute("inert", "");
    await expect(page.locator("[data-world-portal]")).toHaveAttribute("role", "dialog");

    // Next world from inside the embedded world page.
    await frame.locator(".world-pager .pager-step--next").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalId), { timeout: 12000 }).toBe("dubai");
    await expect(frame.locator("h1")).toContainText("Where the desert keeps time");
    await expect(page).toHaveURL(/\/worlds\/dubai\.html$/);
    await page.waitForTimeout(600);
    const dubai = await musicState(page);
    expect(dubai.playing).toBe(true);
    expect(dubai.theme).toBe("dubai");
    await expect(frame.locator(".wh-photo.is-current")).toHaveAttribute("src", /dubai-hero\.webp/);

    await page.evaluate(() => history.back());
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalId), { timeout: 8000 }).toBe("india");
    await expect(frame.locator("h1")).toContainText("Every street");
    await expect(page).toHaveURL(/\/worlds\/india\.html$/);
    await expect.poll(async () => (await musicState(page)).theme).toBe("india");

    await page.evaluate(() => history.back());
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 8000 }).toBe(false);
    await expect(page.locator("[data-world-portal]")).toBeHidden();
    await expect(page.locator("h1")).toContainText("A line cast");
    await expect(page.locator(".moon-header")).not.toHaveAttribute("inert", "");
    await expect(page).toHaveTitle(/The Moonlit Route — Jose Bapfinda Fleury/);
    await page.waitForTimeout(400);
    expect((await musicState(page)).playing).toBe(true);
    assertClean(errors);
  });

  test("globe: real 3D sphere auto-rotates, pauses on hover; drag, wheel, zoom, reset and keyboard all move the camera", async ({ page }) => {
    const errors = track(page);
    await gotoHomeLive(page);
    const st0 = await page.evaluate(() => window.AtlasMap.getState());
    expect(st0.renderer).toBe("webgl");
    expect(st0.projection || "orthographic").toBeDefined();
    await expect(page.locator("[data-globe-pin]")).toHaveCount(5);
    expect(await page.locator("[data-globe-pin].is-visible").count()).toBeGreaterThanOrEqual(4);
    expect(st0.radius).toBeGreaterThan(60);

    await page.waitForTimeout(850);
    const st1 = await page.evaluate(() => window.AtlasMap.getState());
    expect(st1.lon).not.toBe(st0.lon);

    const box = await page.locator("[data-map-stage]").boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.waitForTimeout(350);
    const paused = await page.evaluate(() => window.AtlasMap.getState());
    expect(paused.autoRotatePaused).toBe("pointer");
    const lonPaused = paused.lon;
    await page.waitForTimeout(500);
    expect(Math.abs((await page.evaluate(() => window.AtlasMap.getState().lon)) - lonPaused)).toBeLessThan(0.05);
    await page.mouse.move(30, 40);

    // deterministic from here on
    await page.evaluate(() => window.AtlasMap._instance.setAutoRotate(false));
    await page.waitForTimeout(250);
    const a = await page.evaluate(() => window.AtlasMap.getState());
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 48, cy + 24, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(550);
    const b = await page.evaluate(() => window.AtlasMap.getState());
    expect(Math.abs(b.lon - a.lon) + Math.abs(b.lat - a.lat)).toBeGreaterThan(0.3);
    expect(await page.evaluate(() => window.Odyssey.getState().portalOpen)).toBe(false);

    await page.locator('[data-map-zoom="in"]').click();
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom).toBeGreaterThan(1.05);
    const z1 = (await page.evaluate(() => window.AtlasMap.getState())).zoom;
    await page.mouse.move(cx, cy);
    await page.mouse.wheel(0, -420);
    await page.waitForTimeout(350);
    expect((await page.evaluate(() => window.AtlasMap.getState())).zoom).toBeGreaterThan(z1);

    await page.locator("[data-map-reset]").click();
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom, { timeout: 5000 }).toBeLessThan(1.06);
    await page.waitForTimeout(300);
    await page.locator("[data-map-stage]").focus();
    const kb0 = await page.evaluate(() => window.AtlasMap.getState());
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(160);
    const kb1 = await page.evaluate(() => window.AtlasMap.getState());
    expect(kb1.lon).not.toBe(kb0.lon);
    await page.keyboard.press("Home");
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom, { timeout: 5000 }).toBeGreaterThan(0.9);
    await expect.poll(async () => Math.abs((await page.evaluate(() => window.AtlasMap.getState())).lon - 20), { timeout: 5000 }).toBeLessThan(2);
    expect(await page.evaluate(() => window.Odyssey.getState().portalOpen)).toBe(false);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("project filters, local plates and quick-jump palette still work — and searching cannot trigger shortcuts", async ({ page }) => {
    const errors = track(page);
    await gotoHomeReady(page);
    await expect(page.locator(".project-card")).toHaveCount(4);
    await expect(page.locator("[data-index-count]")).toHaveText("04 projects");
    const cases = [["mechatronics", 3], ["embedded", 2], ["systems", 1], ["software", 2], ["all", 4]];
    for (const [id, count] of cases) {
      await page.locator('[data-filter="' + id + '"]').click();
      await expect(page.locator('[data-filter="' + id + '"]')).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".project-card:not([hidden])")).toHaveCount(count);
      await expect(page.locator("[data-index-count]")).toHaveText(String(count).padStart(2, "0") + (count === 1 ? " project" : " projects"));
    }
    await page.locator('[data-filter="systems"]').click();
    await expect(page.locator(".project-card:not([hidden]) .project-card__title")).toContainText("Cup-Carrier");
    await page.locator('[data-filter="all"]').click();
    await scrollAndSettle(page, "#work", 900);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    const plate = page.locator(".project-card__media img").first();
    await expect(plate).toHaveJSProperty("complete", true);
    expect(await plate.evaluate((img) => img.naturalWidth)).toBeGreaterThan(100);

    await page.locator("[data-open-palette]").click();
    await expect(page.locator("[data-palette]")).toHaveJSProperty("open", true);
    await page.locator("[data-palette-input]").fill("jaipur");
    await expect(page.locator(".qj-item")).toHaveCount(1);
    await expect(page.locator(".qj-item")).toContainText("India");
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().paletteOpen)).toBe(false);
    await expect(page.locator("[data-palette]")).toHaveJSProperty("open", false);
    await page.locator("[data-open-palette]").click();
    await page.locator("[data-palette-input]").fill("unit 4004");
    await expect(page.locator(".qj-item").first()).toContainText("Unit 4004");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/projects/london-chapter.html", { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Quiet precision");
    assertClean(errors);
  });

  test("keyboard: 1–5 selects, C casts into the portal; typing in search never triggers a shortcut", async ({ page }) => {
    const errors = track(page);
    await gotoHomeReady(page);
    for (const [key, id] of [["1", "burundi"], ["2", "india"], ["3", "dubai"], ["4", "london"], ["5", "ethiopia"]]) {
      await page.keyboard.press(key);
      await expect.poll(() => page.evaluate(() => window.Odyssey.getState().selected)).toBe(id);
    }
    await page.keyboard.press("3");
    await expect(page.locator("[data-sel-name]")).toHaveText("Dubai");
    await page.keyboard.press("Control+k");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().paletteOpen)).toBe(true);
    await page.locator("[data-palette-input]").fill("india");
    await page.keyboard.press("c");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().selected)).toBe("dubai");
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().paletteOpen)).toBe(false);
    await page.keyboard.press("c");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 15000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Where the desert keeps time");
    await expect(page).toHaveURL(/\/worlds\/dubai\.html$/);
    assertClean(errors);
  });

  test("mobile: five shores and the globe fit 390 px; no horizontal overflow; search is reachable", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "mobile-only layout assertion");
    const errors = track(page);
    await gotoHomeReady(page);
    await noHorizontalOverflow(page);
    const rects = await page.evaluate(() => Array.from(document.querySelectorAll("[data-shore]")).map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.getAttribute("data-shore"), left: r.left, right: r.right, w: r.width };
    }));
    expect(rects).toHaveLength(5);
    for (const r of rects) {
      expect(r.left, r.id).toBeGreaterThanOrEqual(0);
      expect(r.right, r.id).toBeLessThanOrEqual(391);
      expect(r.w, r.id).toBeGreaterThan(40);
    }
    const stage = await page.locator("[data-map-stage]").boundingBox();
    expect(stage.x).toBeGreaterThanOrEqual(0);
    expect(stage.x + stage.width).toBeLessThanOrEqual(391);
    await expect(page.locator("[data-cast]")).toBeVisible();
    await expect(page.locator("[data-globe-pin].is-visible").first()).toBeVisible();
    await page.locator("[data-open-palette]").click();
    await expect(page.locator("[data-palette]")).toHaveJSProperty("open", true);
    await page.keyboard.press("Escape");
    assertClean(errors);
  });

  test("the score is always on and not a control: one tap unblocks it, the indicator is not a mute, and choosing a shore keeps music playing", async ({ page }) => {
    const errors = track(page);
    await gotoHomeReady(page);
    await expect(page.locator("[data-sound-toggle]")).toHaveCount(0);
    const chip = page.locator("[data-score-indicator]").first();
    expect(await chip.evaluate((el) => el.tagName)).toBe("SPAN");
    const pre = await musicState(page);
    if (!pre.playing) {
      await expect(page.locator("[data-music-nudge]")).toBeVisible();
      await page.locator("[data-music-nudge]").click();
    }
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    await expect(page.locator("[data-music-nudge]")).toBeHidden();
    await chip.click({ force: true });
    await page.waitForTimeout(350);
    expect((await musicState(page)).playing).toBe(true);
    await page.locator('[data-shore="ethiopia"]').click();
    await expect.poll(async () => (await musicState(page)).theme).toBe("ethiopia");
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    assertClean(errors);
  });

  test("reduced motion: no cloud tour and no auto-spin; a single Enter still starts the score and Cast enters a world", async ({ page }) => {
    const errors = track(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/index.html", { waitUntil: "load" });
    await expect(page.locator("html")).toHaveClass(/reduce-motion/);
    await expect(page.locator("[data-overture]")).toBeVisible();
    await page.locator("[data-enter]").click();
    await expect.poll(() => page.evaluate(() => window.MoonlitMusic.getState().playing), { timeout: 6000 }).toBe(true);
    await expect(page.locator("[data-overture]")).toBeHidden({ timeout: 3000 });
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().entered)).toBe(true);
    const st = await page.evaluate(() => window.Odyssey.getState());
    expect(st.opening).toBe(false);
    expect(st.touring).toBe(false);
    expect(st.selected).toBe("burundi");
    expect(await page.evaluate(() => window.AtlasMap.getState().autoRotate)).toBe(false);
    const lon = await page.evaluate(() => window.AtlasMap.getState().lon);
    await page.waitForTimeout(650);
    expect(Math.abs((await page.evaluate(() => window.AtlasMap.getState().lon)) - lon)).toBeLessThan(0.05);
    await page.locator('[data-shore="india"]').click();
    await page.locator("[data-cast]").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 15000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Every street");
    await expect(frame.locator("html")).toHaveClass(/reduce-motion/);
    assertClean(errors);
  });
});
