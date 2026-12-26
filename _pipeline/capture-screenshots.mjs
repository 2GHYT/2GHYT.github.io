/* Curated final screenshots for review + verification.
   Run from the workspace root:  node _pipeline/capture-screenshots.mjs
   Uses the local HTTP server on :4173 (starts one if needed) and installed Edge/Chrome.
   Writes JPEGs to _pipeline/screenshots/ (ignored) and selected previews to
   assets/images/preview/ (committed, referenced by README.md and VERIFICATION.md). */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, "..");
const OUT = path.join(DIR, "screenshots");
const PREVIEW = path.join(ROOT, "assets", "images", "preview");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(PREVIEW, { recursive: true });
const BASE = "http://127.0.0.1:4173";

const candidates = [
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
].filter(Boolean);
const executablePath = candidates.find((p) => fs.existsSync(p));

async function ensureServer() {
  try { const r = await fetch(BASE + "/index.html"); if (r.ok) return null; } catch (e) {}
  const child = spawn(process.execPath, ["serve.mjs"], { cwd: DIR, stdio: "ignore", windowsHide: true });
  for (let i = 0; i < 30; i += 1) {
    await new Promise((r) => setTimeout(r, 200));
    try { const r = await fetch(BASE + "/index.html"); if (r.ok) return child; } catch (e) {}
  }
  throw new Error("Local server did not start");
}

const manifest = [];
async function shot(page, name, preview) {
  const buf = await page.screenshot({ type: "jpeg", quality: 82 });
  fs.writeFileSync(path.join(OUT, name), buf);
  if (preview) fs.writeFileSync(path.join(PREVIEW, preview), buf);
  manifest.push({ file: name, preview: preview || null, bytes: buf.length });
  console.log("shot", name, preview ? "→ preview/" + preview : "", Math.round(buf.length / 1024) + " KB");
}
const wait = (page, ms) => page.waitForTimeout(ms);

const started = await ensureServer();
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
try {
  // ---------- desktop: cloud opening → cast tour → globe home ----------
  const desk = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await desk.goto(BASE + "/index.html", { waitUntil: "load" });
  await wait(desk, 950);
  await shot(desk, "01-overture-clouds-1440.jpg", "overture.jpg");
  await desk.locator("[data-enter]").click();
  await desk.waitForFunction(() => document.querySelector("[data-odyssey]").classList.contains("is-taking"), null, { timeout: 9000 });
  await shot(desk, "02-opening-rod-take-1440.jpg");
  await desk.waitForFunction(() => window.Odyssey.getState().touring && window.Odyssey.getState().tourStep === 2, null, { timeout: 9000 });
  await wait(desk, 520);
  await shot(desk, "03-opening-tour-india-1440.jpg", "opening-rod.jpg");
  await desk.locator("[data-skip-intro]").click();
  await wait(desk, 900);
  await shot(desk, "04-home-globe-1440.jpg", "moon-home.jpg");

  await desk.locator("#work").scrollIntoViewIfNeeded();
  await wait(desk, 900);
  await shot(desk, "05-project-index-1440.jpg", "project-index.jpg");
  await desk.locator("#about").scrollIntoViewIfNeeded();
  await wait(desk, 700);
  await shot(desk, "06-about-1440.jpg");
  await desk.evaluate(() => window.scrollTo(0, 0));

  // ---------- worlds: real heroes, galleries, video, play cards ----------
  await desk.goto(BASE + "/worlds/india.html", { waitUntil: "load" });
  await wait(desk, 1100);
  await shot(desk, "07-world-india-delhi-1440.jpg", "world-india-delhi.jpg");
  await desk.locator('[data-place-tab="jaipur"]').click();
  await wait(desk, 1500);
  await desk.evaluate(() => window.scrollTo(0, 0));
  await wait(desk, 400);
  await shot(desk, "08-world-india-jaipur-1440.jpg", "world-india-jaipur.jpg");
  await desk.locator("[data-print-widget]").scrollIntoViewIfNeeded();
  await wait(desk, 800);
  await desk.locator('[data-print-colour="1"]').click();
  await desk.locator(".print-cell").nth(0).click();
  await desk.locator(".print-cell").nth(5).click();
  await desk.locator(".print-cell").nth(6).click();
  await desk.locator(".print-cell").nth(11).click();
  await wait(desk, 600);
  await shot(desk, "09-play-block-print-1440.jpg", "play-block-print.jpg");
  await desk.locator("#gallery").scrollIntoViewIfNeeded();
  await wait(desk, 700);
  await desk.locator(".gallery-video").scrollIntoViewIfNeeded();
  await wait(desk, 1300);
  await shot(desk, "10-gallery-india-video-1440.jpg", "gallery-india.jpg");

  await desk.goto(BASE + "/worlds/burundi.html", { waitUntil: "load" });
  await wait(desk, 1500);
  await shot(desk, "11-world-burundi-1440.jpg", "world-burundi.jpg");
  await desk.locator("#gallery").scrollIntoViewIfNeeded();
  await wait(desk, 900);
  await shot(desk, "12-world-burundi-gallery-1440.jpg");

  await desk.goto(BASE + "/worlds/dubai.html", { waitUntil: "load" });
  await wait(desk, 1500);
  await shot(desk, "13-world-dubai-1440.jpg", "world-dubai.jpg");

  await desk.goto(BASE + "/worlds/london.html", { waitUntil: "load" });
  await wait(desk, 1200);
  await shot(desk, "14-world-london-1440.jpg", "world-london.jpg");
  await desk.locator("#gallery").scrollIntoViewIfNeeded();
  await wait(desk, 700);
  await desk.locator(".gallery-item--e").scrollIntoViewIfNeeded();
  await wait(desk, 650);
  await shot(desk, "15-gallery-london-rain-1440.jpg", "gallery-london.jpg");
  await desk.locator("[data-weather-widget]").scrollIntoViewIfNeeded();
  await wait(desk, 650);
  await desk.locator('[data-weather-set="downpour"]').click();
  await wait(desk, 800);
  await shot(desk, "16-play-weather-london-1440.jpg", "play-weather.jpg");

  await desk.goto(BASE + "/worlds/ethiopia.html", { waitUntil: "load" });
  await wait(desk, 1200);
  await shot(desk, "17-world-ethiopia-1440.jpg", "world-ethiopia.jpg");
  await desk.locator("[data-pour-widget]").scrollIntoViewIfNeeded();
  await wait(desk, 700);
  await desk.locator("[data-pour-btn]").click();
  await wait(desk, 1100);
  await shot(desk, "18-play-buna-ethiopia-1440.jpg", "play-buna.jpg");
  await desk.locator("#gallery").scrollIntoViewIfNeeded();
  await wait(desk, 700);
  await desk.locator(".gallery-video").scrollIntoViewIfNeeded();
  await wait(desk, 1300);
  await shot(desk, "19-gallery-ethiopia-video-1440.jpg", "gallery-ethiopia.jpg");
  await desk.close();

  // ---------- mobile: clouds → home, Burundi, Ethiopia ----------
  const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await mob.goto(BASE + "/index.html", { waitUntil: "load" });
  await wait(mob, 950);
  await shot(mob, "20-mobile-overture-clouds-390.jpg", "mobile-overture.jpg");
  await mob.locator("[data-enter]").tap();
  await mob.waitForSelector("[data-skip-intro]:visible", { timeout: 6000 });
  await mob.locator("[data-skip-intro]").tap();
  await wait(mob, 1000);
  await shot(mob, "21-mobile-home-globe-390.jpg", "mobile-home.jpg");
  for (const [id, label, preview] of [["burundi", "22-mobile-burundi-390.jpg", "mobile-burundi.jpg"], ["ethiopia", "23-mobile-ethiopia-390.jpg", "mobile-ethiopia.jpg"]]) {
    await mob.goto(BASE + "/worlds/" + id + ".html", { waitUntil: "load" });
    await wait(mob, 900);
    await shot(mob, label, preview);
  }
  await mob.close();
} finally {
  await browser.close();
  if (started) { try { started.kill(); } catch (e) {} }
}
fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({ date: new Date().toISOString(), viewportDesktop: "1440x900", viewportMobile: "390x844", note: "JPEG q82; preview copies live in assets/images/preview/", shots: manifest }, null, 2));
console.log("Screenshots written to", OUT);
