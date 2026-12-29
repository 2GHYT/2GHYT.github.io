import { expect } from "@playwright/test";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export function fileUrl(relative, query = "") {
  const [clean, embedded] = relative.split("?");
  return pathToFileURL(path.join(ROOT, clean)).href + (query || (embedded ? "?" + embedded : ""));
}

/** Track browser errors for one page across navigations. Returns the array. */
export function track(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push("pageerror: " + error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push("console: " + msg.text());
  });
  return errors;
}

export function assertClean(errors) {
  expect(errors, "Browser errors:\n" + errors.join("\n")).toEqual([]);
}

/** Wait until the globe entry is ready and its arrival animation has settled. */
export async function waitEntryReady(page) {
  await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 20000 });
  await expect(page.locator(".entry")).toBeVisible();
  await expect(page.locator("[data-globe-pin]")).toHaveCount(5);
  await page.waitForTimeout(1700);
}

/** Entry with auto-rotation paused for deterministic interaction tests. */
export async function gotoEntry(page) {
  await page.goto("/index.html", { waitUntil: "load" });
  await waitEntryReady(page);
  await page.evaluate(() => {
    const m = window.AtlasMap && window.AtlasMap._instance;
    if (m && m.setAutoRotate) m.setAutoRotate(false);
  });
  await page.waitForTimeout(180);
}

/** Entry with auto-rotation live (for rotation checks). */
export async function gotoEntryLive(page) {
  await page.goto("/index.html", { waitUntil: "load" });
  await waitEntryReady(page);
}

export async function gotoWorld(page, id) {
  await page.goto("/worlds/" + id + ".html", { waitUntil: "load" });
  await expect(page.locator("body")).toHaveAttribute("data-world", id);
  await expect(page.locator("h1")).toBeVisible();
  await page.waitForTimeout(600);
}

/** Start the always-on score with a harmless keypress (entry hides its nudge). */
export async function ensureScore(page, mode = "world") {
  if (!(await page.evaluate(() => !!(window.MoonlitMusic && window.MoonlitMusic.getState().playing)))) {
    if (mode === "world") {
      const nudge = page.locator("[data-music-nudge]");
      if (await nudge.isVisible().catch(() => false)) await nudge.click();
      else await page.keyboard.press("x");
    } else {
      await page.keyboard.press("x");
    }
  }
  await expect.poll(() => page.evaluate(() => !!(window.MoonlitMusic && window.MoonlitMusic.getState().playing)), { timeout: 8000 }).toBe(true);
  await page.waitForTimeout(350);
}

export async function musicState(page) {
  return page.evaluate(() => {
    if (!window.MoonlitMusic) return null;
    const s = window.MoonlitMusic.getState();
    return { theme: s.theme, playing: s.playing, blocked: s.blocked, currentTime: s.currentTime, duration: s.duration, volume: s.volume, embedded: !!s.embedded };
  });
}

export async function noHorizontalOverflow(page) {
  const sizes = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(sizes.scroll, "horizontal overflow: " + sizes.scroll + " > " + sizes.client).toBeLessThanOrEqual(sizes.client + 1);
  return sizes;
}

/** Click a shore / pin / start control and wait for the globe zoom + portal. */
export async function zoomInto(page, id, via = "shore") {
  if (via === "shore") await page.locator('[data-shore="' + id + '"]').click();
  else await page.locator('[data-globe-pin="' + id + '"]').click();
  await expect.poll(() => page.evaluate(() => window.Odyssey.getState().zooming || window.Odyssey.getState().portalOpen), { timeout: 6000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 16000 }).toBe(true);
  const frame = page.frameLocator("[data-world-frame]");
  await expect(frame.locator("h1")).toBeVisible({ timeout: 16000 });
  await page.waitForTimeout(650);
  return frame;
}

export async function backToEntry(page) {
  await page.evaluate(() => history.back());
  await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 10000 }).toBe(false);
  await expect(page.locator("[data-world-portal]")).toBeHidden();
  await page.waitForTimeout(550);
}

export async function scrollAndSettle(page, selector, ms = 650) {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(ms);
}

/** Reveal lazy content and load images without relying on screenshot scrolling. */
export async function revealAll(page) {
  await page.evaluate(async () => {
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    for (const el of Array.from(document.querySelectorAll("[data-reveal]"))) {
      el.scrollIntoView({ block: "center", behavior: "instant" });
      el.classList.add("is-in");
      await new Promise((r) => setTimeout(r, 55));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    root.style.scrollBehavior = prev;
  });
  await page.waitForTimeout(320);
}
