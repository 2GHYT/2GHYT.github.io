import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ROOT, track, assertClean, gotoHomeReady, fileUrl } from "./helpers.mjs";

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
  test("every audited page has names, labels, one h1 and no duplicate ids", async ({ page }) => {
    const errors = track(page);
    const allIssues = [];
    for (const url of AUDIT_PAGES) {
      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(450);
      const issues = await page.evaluate(() => {
        const out = [];
        const visible = (el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return cs.display !== "none" && cs.visibility !== "hidden" && (r.width > 0 || r.height > 0);
        };
        const name = (el) => (el.getAttribute("aria-label") || el.getAttribute("title") || (el.getAttribute("aria-labelledby") ? el.getAttribute("aria-labelledby").split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ") : "") || el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
        document.querySelectorAll("h1").forEach((h) => { if (!h.textContent.trim()) out.push("empty h1"); });
        const h1s = document.querySelectorAll("h1").length;
        if (h1s !== 1) out.push("h1 count = " + h1s);
        document.querySelectorAll("button").forEach((b) => {
          if (b.type === "hidden") return;
          if (!name(b) && !b.querySelector("img[alt]")) out.push("unnamed button: " + b.outerHTML.slice(0, 90));
        });
        document.querySelectorAll("a[href]").forEach((a) => {
          if (!name(a)) out.push("unnamed link: " + a.outerHTML.slice(0, 90));
        });
        document.querySelectorAll("img").forEach((img) => {
          if (!img.hasAttribute("alt")) out.push("img without alt: " + img.getAttribute("src"));
        });
        document.querySelectorAll("input, select, textarea").forEach((field) => {
          const id = field.id;
          const labelled = field.getAttribute("aria-label") || field.getAttribute("aria-labelledby") || (id && document.querySelector('label[for="' + id + '"]')) || field.closest("label");
          if (!labelled) out.push("unlabelled field: " + field.outerHTML.slice(0, 80));
        });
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

  test("overture traps focus, Enter quietly restores the page and skip link works", async ({ page }) => {
    const errors = track(page);
    await page.goto("/index.html", { waitUntil: "load" });
    await expect(page.locator("[data-overture]")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-enter"))).toBe("sound");
    await page.keyboard.press("Tab");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-enter"))).toBe("silent");
    await page.keyboard.press("Tab");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-enter"))).toBe("sound");
    await page.keyboard.press("Shift+Tab");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.getAttribute("data-enter"))).toBe("silent");
    await page.locator('[data-enter="silent"]').click();
    await expect(page.locator("[data-overture]")).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.Odyssey.getState().entered), { timeout: 5000 }).toBe(true);
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true");
    await expect.poll(() => page.evaluate(() => document.activeElement && document.activeElement.hasAttribute("data-cast"))).toBe(true);
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().enabled)).toBe(false);

    // On a fresh load the skip link is the first tab stop and becomes visible.
    await page.goto("/index.html?intro=0", { waitUntil: "load" });
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true");
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    expect(await page.locator(".skip-link").evaluate((el) => getComputedStyle(el).transform)).not.toContain("matrix(1, 0, 0, 1, 0, -200");
    assertClean(errors);
  });

  test("place tabs follow WAI-ARIA arrow-key behaviour", async ({ page }) => {
    const errors = track(page);
    await page.goto("/worlds/india.html", { waitUntil: "load" });
    await page.waitForTimeout(500);
    const tabs = page.locator("[data-place-tab]");
    await tabs.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("body")).toHaveAttribute("data-place", "jaipur");
    await page.keyboard.press("End");
    await expect(tabs.nth(1)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("body")).toHaveAttribute("data-place", "delhi");
    assertClean(errors);
  });
});

test.describe("Performance budget — the calm kind of fast", () => {
  test("home: light transfer, no idle map redraw, audio sleeps when hidden", async ({ page }, testInfo) => {
    const errors = track(page);
    await page.addInitScript(() => {
      window.__longTasks = [];
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.__longTasks.push(Math.round(entry.duration));
        }).observe({ type: "longtask", buffered: true });
      } catch (e) {}
    });
    await gotoHomeReady(page);
    await page.waitForTimeout(1600);
    const first = await page.evaluate(() => {
      const resources = performance.getEntriesByType("resource").map((r) => ({ name: r.name.split("/").pop(), size: r.decodedBodySize || 0, ms: Math.round(r.duration) }));
      return {
        nodes: document.querySelectorAll("*").length,
        resourceCount: resources.length,
        decodedBytes: resources.reduce((sum, r) => sum + r.size, 0),
        resources,
        renders: window.AtlasMap._instance.getRenderCount(),
        longTasks: (window.__longTasks || []).slice(),
        navMs: Math.round(performance.getEntriesByType("navigation")[0]?.duration || 0)
      };
    });
    await page.waitForTimeout(1000);
    const rendersAfter = await page.evaluate(() => window.AtlasMap._instance.getRenderCount());

    // Render-on-demand: the map must not repaint while nothing is happening.
    expect(rendersAfter, "map rendered while idle").toBe(first.renders);
    expect(first.nodes).toBeLessThan(2200);
    expect(first.resourceCount).toBeLessThan(35);
    expect(first.decodedBytes).toBeLessThan(1_500_000);
    expect(first.longTasks.filter((ms) => ms > 250), "very long tasks: " + first.longTasks.join(", ")).toEqual([]);
    expect(first.resources.every((r) => /^(index|atlas-data|world-data|map|soundscape|story-ui|odyssey|fonts|story|home|favicon|4004|webmanifest)/i.test(r.name) || /\.(css|js|woff2|svg|html)$/i.test(r.name)), "unexpected resource: " + JSON.stringify(first.resources.map((r) => r.name))).toBe(true);

    // Screen-reader live region + accessible map label exist.
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("role", "application");
    await expect(page.locator("[data-map-stage]")).toHaveAttribute("aria-label", /Burundi.*India.*Emirates.*Kingdom.*Ethiopia/s);

    // Audio: enable, then simulate a hidden tab; the loop should pause and resume.
    await page.locator(".moon-header [data-sound-toggle]").click();
    await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().running), { timeout: 5000 }).toBe(true);
    const lifecycle = await page.evaluate(async () => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((r) => setTimeout(r, 250));
      const paused = window.MoonlitSound.getState().running;
      Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((r) => setTimeout(r, 350));
      const resumed = window.MoonlitSound.getState().running;
      return { paused, resumed };
    });
    expect(lifecycle.paused, "audio loop kept scheduling while hidden").toBe(false);
    expect(lifecycle.resumed, "audio loop did not resume after returning").toBe(true);
    await page.locator(".moon-header [data-sound-toggle]").click();

    const dir = path.join(ROOT, "_pipeline", "test-results");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "performance-" + testInfo.project.name + ".json"), JSON.stringify({
      project: testInfo.project.name,
      nodes: first.nodes,
      resourceCount: first.resourceCount,
      decodedBytes: first.decodedBytes,
      navMs: first.navMs,
      initialMapRenders: first.renders,
      idleMapRenders: rendersAfter - first.renders,
      longTasks: first.longTasks,
      resources: first.resources
    }, null, 2));
    assertClean(errors);
  });
});
