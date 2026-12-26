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

export async function waitMapReady(page) {
  await expect(page.locator("[data-map-stage]")).toHaveAttribute("data-map-ready", "true", { timeout: 15000 });
  await expect(page.locator("[data-odyssey]")).toHaveClass(/is-entered/);
  await page.waitForTimeout(550);
}

/** Deterministic home at ?intro=0 with auto-rotation paused. */
export async function gotoHomeReady(page) {
  await page.goto("/index.html?intro=0", { waitUntil: "load" });
  await waitMapReady(page);
  await page.evaluate(() => {
    const m = window.AtlasMap && window.AtlasMap._instance;
    if (m && m.setAutoRotate) m.setAutoRotate(false);
  });
  await page.waitForTimeout(180);
}

/** Home without pausing the globe (for auto-rotation checks). */
export async function gotoHomeLive(page) {
  await page.goto("/index.html?intro=0", { waitUntil: "load" });
  await waitMapReady(page);
}

export async function noHorizontalOverflow(page) {
  const sizes = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth
  }));
  expect(sizes.scroll, "horizontal overflow: scrollWidth " + sizes.scroll + " > clientWidth " + sizes.client).toBeLessThanOrEqual(sizes.client + 1);
  return sizes;
}

/** A single tap starts the always-on score if the browser blocked autoplay. */
export async function ensureScore(page) {
  if (!(await page.evaluate(() => !!(window.MoonlitMusic && window.MoonlitMusic.getState().playing)))) {
    const nudge = page.locator("[data-music-nudge]");
    if (await nudge.isVisible().catch(() => false)) await nudge.click();
    else await page.mouse.click(24, 420);
  }
  await expect.poll(() => page.evaluate(() => !!(window.MoonlitMusic && window.MoonlitMusic.getState().playing)), { timeout: 8000 }).toBe(true);
  await page.waitForTimeout(250);
}

export async function musicState(page) {
  return page.evaluate(() => {
    if (!window.MoonlitMusic) return null;
    const s = window.MoonlitMusic.getState();
    return { theme: s.theme, playing: s.playing, blocked: s.blocked, currentTime: s.currentTime, duration: s.duration, embedded: !!s.embedded };
  });
}

/** Click Cast from the home shore console and wait for the portal frame. */
export async function castToWorld(page, id) {
  await page.locator('[data-shore="' + id + '"]').click();
  await expect(page.locator("[data-sel-name]")).not.toBeEmpty();
  await page.locator("[data-cast]").click();
  await expect.poll(() => page.evaluate(() => window.Odyssey.getState().portalOpen), { timeout: 15000 }).toBe(true);
  const frame = page.frameLocator("[data-world-frame]");
  await expect(frame.locator("h1")).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(650);
  return frame;
}

export async function scrollAndSettle(page, selector, ms = 700) {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(ms);
}

export async function revealAll(page) {
  // Trigger IntersectionObserver reveals in document order without relying on
  // a full-page screenshot (which does not scroll). Inline auto behaviour
  // avoids racing CSS smooth scrolling on mobile.
  await page.evaluate(async () => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    const els = Array.from(document.querySelectorAll("[data-reveal]"));
    for (const el of els) {
      el.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    root.style.scrollBehavior = previous;
  });
  await page.waitForTimeout(350);
}
