import { test, expect } from "@playwright/test";
import { track, assertClean, gotoHomeReady, noHorizontalOverflow, scrollAndSettle } from "./helpers.mjs";

test.describe("The Moonlit Route — homepage", () => {
  test("overture → enter with sound → select India → cast → India world", async ({ page }, testInfo) => {
    const errors = track(page);
    await page.goto("/index.html", { waitUntil: "load" });
    await expect(page.locator("[data-overture]")).toBeVisible();
    await expect(page.locator("#overture-title")).toHaveText("The Moonlit Route");
    // Modal initial focus + inert background.
    await expect(page.locator(".moon-header")).toHaveAttribute("inert", "");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().overtureOpen)).toBe(true);

    await page.locator('[data-enter="sound"]').click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().entered), { timeout: 6000 }).toBe(true);
    await expect(page.locator("[data-overture]")).toBeHidden();
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true");
    await expect(page.locator(".moon-header")).not.toHaveAttribute("inert", "");
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().enabled)).toBe(true);
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().running)).toBe(true);
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().theme)).toBe("moon");

    // The Canvas earth is actually painted (not a blank placeholder).
    const painted = await page.evaluate(() => {
      const c = document.querySelector("[data-map-canvas]");
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let bright = 0;
      for (let i = 0; i < d.length; i += 4 * 113) if (d[i] + d[i + 1] + d[i + 2] > 90) bright += 1;
      return { w: c.width, h: c.height, bright };
    });
    expect(painted.w).toBeGreaterThan(200);
    expect(painted.bright).toBeGreaterThan(80);

    // Pick India from the five-shore console.
    await page.locator('[data-shore="india"]').click();
    await expect(page.locator("[data-sel-name]")).toHaveText("India");
    await expect(page.locator("[data-sel-places]")).toContainText("New Delhi");
    await expect(page.locator("[data-direct]")).toHaveAttribute("href", "./worlds/india.html");
    await expect(page.locator('[data-shore="india"]')).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().selected)).toBe("india");
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().theme)).toBe("india");
    await expect(page.locator("[data-cast]")).toContainText("Cast to India");
    // The fishing line is a real curved path from rod to the selected pin.
    const d = await page.locator("[data-line]").getAttribute("d");
    expect(d).toMatch(/^M [\d.]+ [\d.]+ Q [\d.]+ [\d.]+ [\d.]+ [\d.]+$/);

    await page.locator("[data-cast]").click();
    await page.waitForURL("**/worlds/india.html", { timeout: 12000 });
    await expect(page.locator("h1")).toContainText("Every street is");
    await expect(page.locator("body")).toHaveAttribute("data-world", "india");
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().enabled)).toBe(true);
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().theme)).toBe("india");
    assertClean(errors);
  });

  test("map: drag, wheel, +/−, reset, keyboard pan, click a country to cast", async ({ page }, testInfo) => {
    const errors = track(page);
    await gotoHomeReady(page);
    const stage = page.locator("[data-map-stage]");
    const box = await stage.boundingBox();
    expect(box).not.toBeNull();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;

    const start = await page.evaluate(() => window.AtlasMap.getState());
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 48, cy + 26, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(420);
    const dragged = await page.evaluate(() => window.AtlasMap.getState());
    expect(Math.abs(dragged.cx - start.cx) + Math.abs(dragged.cy - start.cy)).toBeGreaterThan(0.2);

    await page.locator('[data-map-zoom="in"]').click();
    await page.waitForTimeout(450);
    const zoomed = await page.evaluate(() => window.AtlasMap.getState());
    expect(zoomed.zoom).toBeGreaterThan(1.05);

    await page.mouse.move(cx, cy);
    await page.mouse.wheel(0, -380);
    await page.waitForTimeout(250);
    const wheeled = await page.evaluate(() => window.AtlasMap.getState());
    expect(wheeled.zoom).toBeGreaterThan(zoomed.zoom);

    await page.locator("[data-map-reset]").click();
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom, { timeout: 5000 }).toBeLessThan(1.06);
    await page.waitForTimeout(350);

    await stage.focus();
    const beforeKey = await page.evaluate(() => window.AtlasMap.getState());
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(160);
    const afterKey = await page.evaluate(() => window.AtlasMap.getState());
    expect(afterKey.cx).toBeGreaterThan(beforeKey.cx);

    // Reset, then click the India pin itself: click = select + cast.
    await page.locator("[data-map-reset]").click();
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom, { timeout: 5000 }).toBeLessThan(1.06);
    await page.waitForTimeout(500);
    const pin = await page.evaluate(() => {
      const p = window.AtlasMap.getStoryScreenPoint("india");
      const r = document.querySelector("[data-map-stage]").getBoundingClientRect();
      return { x: r.left + p.x, y: r.top + p.y };
    });
    await page.mouse.click(pin.x, pin.y);
    await page.waitForURL("**/worlds/india.html", { timeout: 12000 });
    await expect(page.locator("body")).toHaveAttribute("data-world", "india");
    assertClean(errors);
  });

  test("project index filters + quick-jump palette + keyboard safety", async ({ page }) => {
    const errors = track(page);
    await gotoHomeReady(page);
    await expect(page.locator(".project-card")).toHaveCount(4);
    await expect(page.locator("[data-index-count]")).toHaveText("04 projects");

    const cases = [
      ["mechatronics", 3], ["embedded", 2], ["systems", 1], ["software", 2], ["all", 4]
    ];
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
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    // Project plates are local SVG images and should load.
    await expect(page.locator(".project-card__media img").first()).toHaveJSProperty("complete", true);
    expect(await page.locator(".project-card__media img").first().evaluate((img) => img.naturalWidth)).toBeGreaterThan(100);

    // Palette: open, search, Escape with text closes (not just clears input), then navigate.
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
    await page.locator(".qj-item").first().click();
    await page.waitForURL("**/projects/london-chapter.html", { timeout: 10000 });
    await expect(page.locator("h1")).toContainText("Quiet precision");
    assertClean(errors);
  });

  test("keyboard: 1–5 chooses a shore and C casts; shortcuts ignore typing", async ({ page }) => {
    const errors = track(page);
    await gotoHomeReady(page);
    await page.keyboard.press("3");
    await expect(page.locator("[data-sel-name]")).toHaveText("Dubai");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().selected)).toBe("dubai");
    await expect(page.locator("[data-cast]")).toContainText("Cast to Dubai");

    // Typing in the quick-jump search must not trigger map shortcuts.
    await page.keyboard.press("Control+k");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().paletteOpen)).toBe(true);
    await page.locator("[data-palette-input]").fill("india");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().selected)).toBe("dubai");
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().paletteOpen)).toBe(false);

    await page.keyboard.press("c");
    await page.waitForURL("**/worlds/dubai.html", { timeout: 12000 });
    await expect(page.locator("body")).toHaveAttribute("data-world", "dubai");
    assertClean(errors);
  });

  test("mobile: five shores fit, scene fits, no horizontal overflow, search opens", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "mobile-only layout assertion");
    const errors = track(page);
    await gotoHomeReady(page);
    await noHorizontalOverflow(page);
    const rects = await page.evaluate(() => Array.from(document.querySelectorAll("[data-shore]")).map((b) => {
      const r = b.getBoundingClientRect();
      return { id: b.getAttribute("data-shore"), left: r.left, right: r.right, w: r.width };
    }));
    expect(rects).toHaveLength(5);
    for (const r of rects) {
      expect(r.left, r.id).toBeGreaterThanOrEqual(0);
      expect(r.right, r.id).toBeLessThanOrEqual(390 + 1);
      expect(r.w, r.id).toBeGreaterThan(40);
    }
    const map = await page.locator("[data-map-stage]").boundingBox();
    expect(map.x).toBeGreaterThanOrEqual(0);
    expect(map.x + map.width).toBeLessThanOrEqual(391);
    expect(map.y).toBeGreaterThan(0);
    await expect(page.locator("[data-cast]")).toBeVisible();
    await expect(page.locator("[data-line]")).toHaveAttribute("d", /^M /);
    await page.locator("[data-open-palette]").click();
    await expect(page.locator("[data-palette]")).toHaveJSProperty("open", true);
    await page.keyboard.press("Escape");
    assertClean(errors);
  });

  test("reduced motion: preference respected and casting still navigates", async ({ page }) => {
    const errors = track(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoHomeReady(page);
    await expect(page.locator("html")).toHaveClass(/reduce-motion/);
    await expect(page.locator("[data-motion-toggle]")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-motion-label]")).toHaveText("Motion reduced");
    await page.locator('[data-shore="india"]').click();
    await page.locator("[data-cast]").click();
    await page.waitForURL("**/worlds/india.html", { timeout: 8000 });
    await expect(page.locator("body")).toHaveAttribute("data-world", "india");
    assertClean(errors);
  });
});
