import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ROOT, track, assertClean, gotoEntry, gotoEntryLive, waitEntryReady, ensureScore, musicState, zoomInto, backToEntry, revealAll } from "./helpers.mjs";

const AUDIT_PAGES = ["/index.html", "/worlds/burundi.html", "/worlds/india.html", "/worlds/dubai.html", "/worlds/ethiopia.html", "/worlds/london.html"];

test.describe("Accessibility, keyboard and focus", () => {
  test("six pages: names, labels, alt text, labelled videos, unique ids and exactly one h1", async ({ page }) => {
    const errors = track(page);
    const allIssues = [];
    for (const url of AUDIT_PAGES) {
      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(url === "/index.html" ? 1500 : 600);
      await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in")));
      const issues = await page.evaluate(() => {
        const out = [];
        const name = (el) => (el.getAttribute("aria-label") || el.getAttribute("title") || (el.getAttribute("aria-labelledby") ? el.getAttribute("aria-labelledby").split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ") : "") || el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
        const h1s = document.querySelectorAll("h1").length;
        if (h1s !== 1) out.push("h1 count = " + h1s);
        document.querySelectorAll("h1").forEach((h) => { if (!h.textContent.trim()) out.push("empty h1"); });
        document.querySelectorAll("button").forEach((b) => {
          if (b.type === "hidden") return;
          if (!name(b) && !b.querySelector("img[alt]")) out.push("unnamed button: " + b.outerHTML.slice(0, 110));
        });
        document.querySelectorAll("a[href]").forEach((a) => { if (!name(a)) out.push("unnamed link: " + a.outerHTML.slice(0, 110)); });
        document.querySelectorAll("img").forEach((img) => { if (!img.hasAttribute("alt")) out.push("img without alt: " + img.getAttribute("src")); });
        document.querySelectorAll("input, select, textarea").forEach((field) => {
          const id = field.id;
          const labelled = field.getAttribute("aria-label") || field.getAttribute("aria-labelledby") || (id && document.querySelector('label[for="' + id + '"]')) || field.closest("label");
          if (!labelled) out.push("unlabelled field: " + field.outerHTML.slice(0, 90));
        });
        document.querySelectorAll("video:not([aria-hidden='true'])").forEach((v) => { if (!v.getAttribute("aria-label")) out.push("video without label: " + v.outerHTML.slice(0, 90)); });
        const ids = {};
        document.querySelectorAll("[id]").forEach((el) => { ids[el.id] = (ids[el.id] || 0) + 1; });
        Object.entries(ids).forEach(([id, n]) => { if (n > 1) out.push("duplicate id: " + id + " x" + n); });
        if (!document.documentElement.getAttribute("lang")) out.push("html lang missing");
        if (!document.title.trim()) out.push("title empty");
        if (document.querySelector("[data-overture], [data-cast], .odyssey__moon")) out.push("old moon/rod/overture element present");
        return out;
      });
      if (issues.length) allIssues.push(url + ": " + issues.join(" | "));
    }
    expect(allIssues, allIssues.join("\n")).toEqual([]);
    assertClean(errors);
  });

  test("keyboard + focus: skip link first, Enter zooms, focus moves to Cancel, Escape restores the trigger; portal is modal, focuses the world h1 and returns focus on Back", async ({ page }) => {
    const errors = track(page);
    await gotoEntry(page);
    // skip link is first Tab stop
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await page.locator('[data-shore="india"]').focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zoomingId)).toBe("india");
    await expect(page.locator("[data-entry-zoom]")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.hasAttribute("data-zoom-cancel"))).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zooming)).toBe(false);
    await expect(page.locator("[data-entry-zoom]")).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-shore"))).toBe("india");
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom).toBeLessThan(1.06);

    // now Enter again and let it through
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
    const frame = page.frameLocator("[data-world-frame]");
    await expect(frame.locator("h1")).toContainText("Signals that read the room");
    await expect(page.locator("[data-world-portal]")).toHaveAttribute("role", "dialog");
    await expect(page.locator("[data-world-portal]")).toHaveAttribute("aria-modal", "true");
    await expect(page.locator("[data-world-frame]")).toHaveAttribute("title", /India world/);
    for (const sel of [".moon-header", "#main", ".moon-footer"]) await expect(page.locator(sel)).toHaveAttribute("inert", "");
    await expect.poll(() => frame.locator("h1").evaluate((el) => document.activeElement === el), { timeout: 4000 }).toBe(true);
    // programmatic heading focus must not paint a text-box outline
    expect(await frame.locator("h1").evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");

    await page.evaluate(() => history.back());
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 9000 }).toBe(false);
    await expect(page.locator("[data-world-portal]")).toBeHidden();
    await expect(page.locator("#main")).not.toHaveAttribute("inert", "");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-shore"))).toBe("india");
    await expect.poll(async () => (await page.evaluate(() => window.AtlasMap.getState())).zoom).toBeLessThan(1.06);
    assertClean(errors);
  });

  test("entry structure: one visible start control, labelled globe, live status, zoom overlay labelled + Cancel reachable, no old opening", async ({ page }) => {
    const errors = track(page);
    await gotoEntry(page);
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("role", "application");
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("aria-label", /draggable three-dimensional globe.*Burundi.*India.*UAE.*Ethiopia.*UK/s);
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("tabindex", "0");
    await expect(page.locator("[data-entry-start]")).toHaveCount(1);
    await expect(page.locator("[data-map-status]")).toHaveAttribute("aria-live", "polite");
    await expect(page.locator("[data-entry-zoom]")).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator("[data-zoom-cancel]")).toHaveCount(1);
    await expect(page.locator("[data-entry-zoom]")).toBeHidden();
    await expect(page.locator("[data-sound-toggle]")).toHaveCount(0);
    await expect(page.locator("[data-score-label]")).toHaveText("Score on");
    await page.locator('[data-shore="dubai"]').focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-entry-zoom]")).toBeVisible();
    await expect(page.locator("[data-zoom-name]")).toHaveText("Dubai");
    await expect(page.locator("[data-zoom-sub]")).toContainText("UAE");
    await expect(page.locator("[data-zoom-cancel]")).toBeFocused();
    await page.locator("[data-zoom-cancel]").click();
    await expect(page.locator("[data-entry-zoom]")).toBeHidden();
    assertClean(errors);
  });
});

test.describe("Performance budget — globe-first entry", () => {
  test("entry: light first load, live auto-rotation, zero idle redraws once paused, quiet music keeps playing in a hidden tab", async ({ page }, testInfo) => {
    const errors = track(page);
    await page.addInitScript(() => {
      window.__longTasks = [];
      try {
        new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.__longTasks.push(Math.round(entry.duration)); }).observe({ type: "longtask", buffered: true });
      } catch (e) {}
    });
    await gotoEntryLive(page);
    await page.waitForTimeout(500);
    const first = await page.evaluate(() => {
      const resources = performance.getEntriesByType("resource").map((r) => ({ name: r.name.split("/").pop(), size: r.decodedBodySize || 0, ms: Math.round(r.duration) }));
      const g = window.AtlasMap.getState();
      return { nodes: document.querySelectorAll("*").length, resourceCount: resources.length, decodedBytes: resources.reduce((s, r) => s + r.size, 0), resources, renderer: g.renderer, zoomRange: g.zoomRange, renders: window.AtlasMap._instance.getRenderCount(), lon: g.lon, longTasks: (window.__longTasks || []).slice(), navMs: Math.round(performance.getEntriesByType("navigation")[0]?.duration || 0) };
    });
    const gaps = await page.evaluate(() => new Promise((resolve) => {
      const g = []; let last = performance.now();
      function tick(now) { g.push(now - last); last = now; if (g.length < 90) requestAnimationFrame(tick); else resolve(g.slice(1)); }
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

    expect(live.lon).not.toBe(first.lon);
    expect(fps, "rAF fps while the globe spins").toBeGreaterThan(30);
    expect(frameP95, "p95 frame gap ms").toBeLessThan(40);
    expect(frameMax, "worst frame gap ms").toBeLessThan(180);
    expect(autoRps, "auto-rotation renders/s").toBeGreaterThan(20);
    expect(r2, "map kept repainting after spin was paused").toBe(r1);
    expect(["webgl", "canvas2d"]).toContain(first.renderer);
    expect(first.zoomRange[1]).toBeGreaterThanOrEqual(3.5);
    expect(first.nodes).toBeLessThan(2600);
    expect(first.resourceCount).toBeLessThan(45);
    // The entry preloads its 1.88 MB opening track and the 0.82 MB embedded globe texture, so the
    // measured first load is ≈3.6 MB decoded (see VERIFICATION.md). Budget: 4 MB.
    expect(first.decodedBytes).toBeLessThan(4_000_000);
    expect(first.longTasks.filter((ms) => ms > 2000), "catastrophic load task: " + first.longTasks.join(", ")).toEqual([]);

    await ensureScore(page, "entry");
    const m = await musicState(page);
    expect(m.playing).toBe(true);
    expect(m.volume).toBeLessThanOrEqual(0.28);
    const hidden = await page.evaluate(async () => {
      const a = window.MoonlitMusic.getState();
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((r) => setTimeout(r, 500));
      const b = window.MoonlitMusic.getState();
      Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((r) => setTimeout(r, 150));
      const c = window.MoonlitMusic.getState();
      return { playing0: a.playing, playingHidden: b.playing, ct0: a.currentTime, ctHidden: b.currentTime, playingAfter: c.playing, vol: b.volume };
    });
    expect(hidden.playing0).toBe(true);
    expect(hidden.playingHidden, "score paused in a hidden tab").toBe(true);
    expect(hidden.playingAfter).toBe(true);
    expect(hidden.ctHidden).toBeGreaterThan(hidden.ct0);
    expect(hidden.vol).toBeLessThanOrEqual(0.28);

    const dir = path.join(ROOT, "_pipeline", "test-results");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "performance-" + testInfo.project.name + ".json"), JSON.stringify({
      project: testInfo.project.name,
      renderer: first.renderer,
      zoomRange: first.zoomRange,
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
