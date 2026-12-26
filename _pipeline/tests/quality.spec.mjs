import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ROOT, track, assertClean, gotoHomeReady, gotoHomeLive, waitMapReady, ensureScore, musicState, castToWorld } from "./helpers.mjs";

const AUDIT_PAGES = [
  "/index.html?intro=0",
  "/worlds/burundi.html",
  "/worlds/india.html",
  "/worlds/dubai.html",
  "/worlds/london.html",
  "/worlds/ethiopia.html",
  "/about-burundi.html",
  "/projects/london-chapter.html",
  "/projects/india-chapter.html"
];

test.describe("Accessibility, keyboard and polish", () => {
  test("every audited page has names, labels, alt text, one h1 and no duplicate ids", async ({ page }) => {
    const errors = track(page);
    const allIssues = [];
    for (const url of AUDIT_PAGES) {
      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(550);
      const issues = await page.evaluate(() => {
        const out = [];
        const name = (el) => (el.getAttribute("aria-label") || el.getAttribute("title") || (el.getAttribute("aria-labelledby") ? el.getAttribute("aria-labelledby").split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ") : "") || el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
        const h1s = document.querySelectorAll("h1").length;
        if (h1s !== 1) out.push("h1 count = " + h1s);
        document.querySelectorAll("h1").forEach((h) => { if (!h.textContent.trim()) out.push("empty h1"); });
        document.querySelectorAll("button").forEach((b) => {
          if (b.type === "hidden") return;
          if (!name(b) && !b.querySelector("img[alt]")) out.push("unnamed button: " + b.outerHTML.slice(0, 90));
        });
        document.querySelectorAll("a[href]").forEach((a) => { if (!name(a)) out.push("unnamed link: " + a.outerHTML.slice(0, 90)); });
        document.querySelectorAll("img").forEach((img) => { if (!img.hasAttribute("alt")) out.push("img without alt: " + img.getAttribute("src")); });
        document.querySelectorAll("input, select, textarea").forEach((field) => {
          const id = field.id;
          const labelled = field.getAttribute("aria-label") || field.getAttribute("aria-labelledby") || (id && document.querySelector('label[for="' + id + '"]')) || field.closest("label");
          if (!labelled) out.push("unlabelled field: " + field.outerHTML.slice(0, 80));
        });
        document.querySelectorAll("video:not([aria-hidden='true'])").forEach((v) => { if (!v.getAttribute("aria-label")) out.push("video without label: " + v.outerHTML.slice(0, 90)); });
        const ids = {};
        document.querySelectorAll("[id]").forEach((el) => { ids[el.id] = (ids[el.id] || 0) + 1; });
        Object.entries(ids).forEach(([id, n]) => { if (n > 1) out.push("duplicate id: " + id + " x" + n); });
        if (!document.documentElement.getAttribute("lang")) out.push("html lang missing");
        if (!document.title.trim()) out.push("title empty");
        return out;
      });
      if (issues.length) allIssues.push(url + ": " + issues.join(" | "));
    }
    expect(allIssues, allIssues.join("\n")).toEqual([]);
    assertClean(errors);
  });

  test("overture: single Enter is the only choice, focus stays trapped, Skip restores focus and the skip link comes first", async ({ page }) => {
    const errors = track(page);
    await page.goto("/index.html", { waitUntil: "load" });
    await expect(page.locator("[data-overture]")).toBeVisible();
    await expect(page.locator("[data-overture] [data-enter]")).toHaveCount(1);
    await expect(page.locator("[data-overture] a[href], [data-overture] button")).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-enter"))).toBe("start");
    await page.keyboard.press("Tab");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-enter"))).toBe("start");
    await page.keyboard.press("Shift+Tab");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-enter"))).toBe("start");
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.MoonlitMusic.getState().playing), { timeout: 6000 }).toBe(true);
    await expect(page.locator("[data-skip-intro]")).toBeVisible({ timeout: 5000 });
    await page.locator("[data-skip-intro]").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().opening)).toBe(false);
    await expect(page.locator("[data-overture]")).toBeHidden();
    await expect(page.locator("body")).not.toHaveClass(/is-locked/);
    await expect(page.locator(".moon-header")).not.toHaveAttribute("inert", "");
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.hasAttribute("data-cast")), { timeout: 5000 }).toBe(true);

    await page.goto("/index.html?intro=0", { waitUntil: "load" });
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true");
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    expect(await page.locator(".skip-link").evaluate((el) => getComputedStyle(el).transform)).not.toContain("matrix(1, 0, 0, 1, 0, -200");
    assertClean(errors);
  });

  test("place tabs follow WAI-ARIA arrow-key behaviour and switch the real photo", async ({ page }) => {
    const errors = track(page);
    await page.goto("/worlds/india.html", { waitUntil: "load" });
    await page.waitForTimeout(500);
    const tabs = page.locator("[data-place-tab]");
    await tabs.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("body")).toHaveAttribute("data-place", "jaipur");
    await page.waitForTimeout(1200);
    await expect(page.locator(".wh-photo.is-current")).toHaveAttribute("src", /india-jaipur-hero\.webp/);
    await page.keyboard.press("Home");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("body")).toHaveAttribute("data-place", "delhi");
    assertClean(errors);
  });

  test("world portal is a modal, moves focus into the embedding world and restores it on Back", async ({ page }) => {
    const errors = track(page);
    await gotoHomeReady(page);
    await ensureScore(page);
    await page.locator('[data-shore="india"]').click();
    await page.locator("[data-cast]").click();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 15000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Every street");
    await expect(page.locator("[data-world-portal]")).toHaveAttribute("role", "dialog");
    await expect(page.locator("[data-world-portal]")).toHaveAttribute("aria-modal", "true");
    await expect(page.locator("[data-world-frame]")).toHaveAttribute("title", /India world/);
    for (const sel of [".moon-header", "#main", ".moon-footer"]) await expect(page.locator(sel)).toHaveAttribute("inert", "");
    await expect.poll(() => frame.locator("h1").evaluate((el) => document.activeElement === el), { timeout: 3000 }).toBe(true);
    await page.evaluate(() => history.back());
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 8000 }).toBe(false);
    await expect(page.locator("[data-world-portal]")).toBeHidden();
    await expect(page.locator("#main")).not.toHaveAttribute("inert", "");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.hasAttribute("data-cast")), { timeout: 2000 }).toBe(true);
    assertClean(errors);
  });
});

test.describe("Performance budget — a living globe with nothing wasted", () => {
  test("home: light first load, live auto-rotation, zero idle redraws once paused, and music keeps playing in a hidden tab", async ({ page }, testInfo) => {
    const errors = track(page);
    await page.addInitScript(() => {
      window.__longTasks = [];
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.__longTasks.push(Math.round(entry.duration));
        }).observe({ type: "longtask", buffered: true });
      } catch (e) {}
    });
    await gotoHomeLive(page);
    await page.waitForTimeout(1400);
    const first = await page.evaluate(() => {
      const resources = performance.getEntriesByType("resource").map((r) => ({ name: r.name.split("/").pop(), size: r.decodedBodySize || 0, ms: Math.round(r.duration) }));
      const g = window.AtlasMap.getState();
      return {
        nodes: document.querySelectorAll("*").length,
        resourceCount: resources.length,
        decodedBytes: resources.reduce((sum, r) => sum + r.size, 0),
        resources,
        renderer: g.renderer,
        renders: window.AtlasMap._instance.getRenderCount(),
        lon: g.lon,
        longTasks: (window.__longTasks || []).slice(),
        navMs: Math.round(performance.getEntriesByType("navigation")[0]?.duration || 0)
      };
    });
    const gaps = await page.evaluate(() => new Promise((resolve) => {
      const g = [];
      let last = performance.now();
      function tick(now) {
        g.push(now - last);
        last = now;
        if (g.length < 90) requestAnimationFrame(tick);
        else resolve(g.slice(1));
      }
      requestAnimationFrame(tick);
    }));
    const spinMs = gaps.reduce((a, b) => a + b, 0);
    const live = await page.evaluate(() => ({ lon: window.AtlasMap.getState().lon, renders: window.AtlasMap._instance.getRenderCount(), perf: window.AtlasMap._instance.getPerf() }));
    const sorted = [...gaps].sort((a, b) => a - b);
    const frameP95 = sorted[Math.floor(sorted.length * 0.95)];
    const frameMax = sorted[sorted.length - 1];
    const fps = Math.round((1000 / (spinMs / gaps.length)) * 10) / 10;
    const autoRps = Math.round(((live.renders - first.renders) / (spinMs / 1000)) * 10) / 10;

    await page.evaluate(() => window.AtlasMap._instance.setAutoRotate(false));
    await page.waitForTimeout(350);
    const r1 = await page.evaluate(() => window.AtlasMap._instance.getRenderCount());
    await page.waitForTimeout(900);
    const r2 = await page.evaluate(() => window.AtlasMap._instance.getRenderCount());

    // Auto-rotation is real and smooth; render-on-demand resumes once paused.
    expect(live.lon).not.toBe(first.lon);
    expect(fps, "rAF fps while the globe spins").toBeGreaterThan(30);
    expect(frameP95, "p95 frame gap ms during the spin").toBeLessThan(40);
    expect(frameMax, "worst frame gap ms during a one-second spin").toBeLessThan(180);
    expect(autoRps, "auto-rotation renders per second").toBeGreaterThan(20);
    expect(r2, "map kept repainting after spin was paused").toBe(r1);
    expect(["webgl", "canvas2d"]).toContain(first.renderer);
    expect(first.nodes).toBeLessThan(3200);
    expect(first.resourceCount).toBeLessThan(45);
    expect(first.decodedBytes).toBeLessThan(2_600_000);
    // Headless Edge initialises WebGL on software GL here: the cold shader/texture
    // start can produce one long task during load. We record it transparently and
    // only fail on a catastrophic (>2 s) stall; steady-state frame pacing is the
    // real smoothness budget asserted above.
    expect(first.longTasks.filter((ms) => ms > 2000), "catastrophic load task: " + first.longTasks.join(", ")).toEqual([]);

    // The 3D globe carries a real accessible name + instructions.
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("role", "application");
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("aria-label", /rotating three-dimensional globe.*Burundi.*India.*Emirates.*Kingdom.*Ethiopia/s);

    // Always-on recorded score, and it stays on when the tab is hidden.
    if (!(await page.evaluate(() => window.MoonlitMusic.getState().playing))) await page.locator("[data-music-nudge]").click();
    await expect.poll(async () => (await musicState(page)).playing).toBe(true);
    const hidden = await page.evaluate(async () => {
      const a = window.MoonlitMusic.getState();
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((r) => setTimeout(r, 500));
      const b = window.MoonlitMusic.getState();
      Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((r) => setTimeout(r, 200));
      const c = window.MoonlitMusic.getState();
      return { playing0: a.playing, playingHidden: b.playing, ct0: a.currentTime, ctHidden: b.currentTime, playingAfter: c.playing };
    });
    expect(hidden.playing0).toBe(true);
    expect(hidden.playingHidden, "score paused in a hidden tab").toBe(true);
    expect(hidden.playingAfter).toBe(true);
    expect(hidden.ctHidden).toBeGreaterThan(hidden.ct0);

    const dir = path.join(ROOT, "_pipeline", "test-results");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "performance-" + testInfo.project.name + ".json"), JSON.stringify({
      project: testInfo.project.name,
      renderer: first.renderer,
      nodes: first.nodes,
      resourceCount: first.resourceCount,
      decodedBytes: first.decodedBytes,
      navMs: first.navMs,
      fps,
      frameP95Ms: Math.round(frameP95 * 10) / 10,
      frameMaxMs: Math.round(frameMax * 10) / 10,
      autoRendersPerSec: autoRps,
      avgRenderMs: live.perf.avgRenderMs,
      maxRenderMs: live.perf.maxRenderMs,
      initialMapRenders: first.renders,
      idleMapRendersAfterPause: r2 - r1,
      loadLongTasks: first.longTasks,
      resources: first.resources
    }, null, 2));
    assertClean(errors);
  });
});
