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
  await page.waitForTimeout(600);
}

export async function gotoHomeReady(page) {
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

export async function enableSound(page) {
  await page.locator(".moon-header [data-sound-toggle]").click();
  await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().enabled), { timeout: 5000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => window.MoonlitSound.getState().running), { timeout: 5000 }).toBe(true);
}

export async function scrollAndSettle(page, selector, ms = 700) {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(ms);
}

export async function revealAll(page) {
  // Trigger IntersectionObserver reveals in document order without relying on
  // a full-page screenshot (which does not scroll).
  await page.evaluate(async () => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto"; // CSS smooth scroll would outrun the observer on mobile
    const els = Array.from(document.querySelectorAll("[data-reveal]"));
    for (const el of els) {
      el.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    root.style.scrollBehavior = previous;
  });
  await page.waitForTimeout(350);
}
