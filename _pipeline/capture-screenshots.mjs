/* Curated final screenshots for review + verification.
   Run from the workspace root:  node _pipeline/capture-screenshots.mjs
   It uses the local HTTP server (starts one if needed) and an installed Edge/Chrome. */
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
async function shot(page, name, opts = {}) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, ...opts });
  const stat = fs.statSync(file);
  manifest.push({ file: name, bytes: stat.size });
  console.log("shot", name, Math.round(stat.size / 1024) + " KB");
}
async function settle(page, ms = 850) { await page.waitForTimeout(ms); }

const started = await ensureServer();
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
try {
  // ---------- desktop ----------
  const desk = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await desk.goto(BASE + "/index.html", { waitUntil: "load" });
  await settle(desk, 800);
  await shot(desk, "01-overture-1440.png");
  await desk.locator('[data-enter="silent"]').click();
  await settle(desk, 1400);
  await shot(desk, "02-home-moon-1440.png");

  // project index and about
  await desk.locator("#work").scrollIntoViewIfNeeded();
  await settle(desk, 900);
  await shot(desk, "14-work-index-1440.png");
  await desk.locator("#about").scrollIntoViewIfNeeded();
  await settle(desk, 900);
  await shot(desk, "15-about-1440.png");

  // India cast / Jaipur scene
  await desk.goto(BASE + "/worlds/india.html", { waitUntil: "load" });
  await settle(desk, 900);
  await shot(desk, "04-world-india-delhi-1440.png");
  await desk.locator('[data-place-tab="jaipur"]').click();
  await desk.waitForTimeout(1100);
  await desk.evaluate(() => window.scrollTo(0, 0));
  await settle(desk, 500);
  await shot(desk, "05-world-india-jaipur-1440.png");
  await desk.locator("[data-print-widget]").scrollIntoViewIfNeeded();
  await settle(desk, 800);
  await shot(desk, "10-play-block-print-1440.png");

  for (const [id, label] of [["burundi", "06-world-burundi-1440.png"], ["dubai", "07-world-dubai-1440.png"], ["london", "08-world-london-1440.png"], ["ethiopia", "09-world-ethiopia-1440.png"]]) {
    await desk.goto(BASE + "/worlds/" + id + ".html", { waitUntil: "load" });
    await settle(desk, 950);
    await shot(desk, label);
    if (id === "ethiopia") {
      await desk.locator("[data-pour-widget]").scrollIntoViewIfNeeded();
      await settle(desk, 700);
      await desk.locator("[data-pour-btn]").click();
      await settle(desk, 1000);
      await shot(desk, "11-play-buna-1440.png");
    }
    if (id === "london") {
      await desk.locator("#culture").scrollIntoViewIfNeeded();
      await settle(desk, 800);
      await desk.locator('[data-weather-set="downpour"]').click();
      await settle(desk, 600);
      await shot(desk, "13-play-weather-1440.png");
    }
  }
  await desk.close();

  // ---------- mobile ----------
  const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await mob.goto(BASE + "/index.html?intro=0", { waitUntil: "load" });
  await settle(mob, 1600);
  await shot(mob, "03-home-moon-390.png");
  for (const [id, label] of [["burundi", "12-world-burundi-390.png"], ["india", "16-world-india-390.png"], ["ethiopia", "17-world-ethiopia-390.png"]]) {
    await mob.goto(BASE + "/worlds/" + id + ".html", { waitUntil: "load" });
    await settle(mob, 850);
    await shot(mob, label);
  }
  await mob.close();
} finally {
  await browser.close();
  if (started) { try { started.kill(); } catch (e) {} }
}
fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({ date: new Date().toISOString(), viewportDesktop: "1440x900", viewportMobile: "390x844", shots: manifest }, null, 2));
console.log("Screenshots written to", OUT);
