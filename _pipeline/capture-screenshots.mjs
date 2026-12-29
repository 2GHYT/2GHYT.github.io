/* Curated final screenshots for review + verification — Round 4 (globe-first entry).
   Run from the workspace root:  node _pipeline/capture-screenshots.mjs
   Uses the local HTTP server on :4173 (starts one if needed) and installed Edge/Chrome.
   Writes JPEGs to _pipeline/screenshots/ (ignored) and selected previews to
   assets/images/preview/ (committed, referenced by README.md and VERIFICATION.md).
   Stale preview JPGs that this script no longer produces are removed. */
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
const kept = new Set();
function saveShot(buf, name, preview) {
  fs.writeFileSync(path.join(OUT, name), buf);
  if (preview) { fs.writeFileSync(path.join(PREVIEW, preview), buf); kept.add(preview); }
  manifest.push({ file: name, preview: preview || null, bytes: buf.length });
  console.log("shot", name, preview ? "→ preview/" + preview : "", Math.round(buf.length / 1024) + " KB");
}
async function shot(page, name, preview) {
  saveShot(await page.screenshot({ type: "jpeg", quality: 82 }), name, preview);
}
/* CDP capture is immediate (no Playwright stability waits), so it can freeze
   timing-sensitive transition frames before the portal replaces the overlay. */
async function cdpShot(cdp, name, preview) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 82, fromSurface: true });
  saveShot(Buffer.from(data, "base64"), name, preview);
}
const wait = (page, ms) => page.waitForTimeout(ms);

async function revealAll(page) {
  await page.evaluate(() => {
    document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in"));
    document.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch (e) {} });
  });
}
async function cleanWorld(page, section) {
  await page.addStyleTag({ content: "[data-music-nudge]{display:none!important} html{scroll-behavior:auto!important}" });
  await page.evaluate(() => document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in")));
  if (section) {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 24);
    }, section);
  } else {
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  await wait(page, 800);
}

const started = await ensureServer();
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
try {
  // ---------- desktop: globe entry → cloud/land zoom → portal → ledger ----------
  const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const desk = await deskCtx.newPage();
  await desk.goto(BASE + "/index.html", { waitUntil: "load" });
  await desk.waitForSelector('[data-map-stage][data-map-ready="true"]', { timeout: 20000 });
  await wait(desk, 2100);
  await desk.evaluate(() => { try { window.AtlasMap._instance.setAutoRotate(false); } catch (e) {} });
  await wait(desk, 250);
  await shot(desk, "01-entry-globe-1440.jpg", "entry-globe.jpg");

  const cdp = await desk.context().newCDPSession(desk);
  const t0 = Date.now();
  await desk.locator('[data-shore="india"]').click();
  await desk.waitForFunction(() => document.querySelector("[data-entry-zoom]")?.dataset.phase === "clouds", null, { timeout: 6000 });
  // Freeze the cloud-rush frame around 1.0 s after the click (land opens at 1.22 s).
  const wClouds = 1000 - (Date.now() - t0); if (wClouds > 0) await wait(desk, wClouds);
  await cdpShot(cdp, "02-entry-zoom-clouds-1440.jpg", "entry-clouds.jpg");
  await desk.waitForFunction(() => document.querySelector("[data-entry-zoom]")?.dataset.phase === "land", null, { timeout: 6000 });
  // Land reveal frame around 1.7 s after the click (portal opens at 2.28 s).
  const wLand = 1700 - (Date.now() - t0); if (wLand > 0) await wait(desk, wLand);
  await cdpShot(cdp, "03-entry-zoom-land-1440.jpg", "entry-land.jpg");

  await desk.waitForFunction(() => window.Odyssey.getState().portalOpen === true, null, { timeout: 15000 });
  const frame = desk.frameLocator("[data-world-frame]");
  await frame.locator("h1").waitFor({ timeout: 15000 });
  await frame.locator("h1").evaluate((el) => el.scrollIntoView());
  await wait(desk, 1600);
  await shot(desk, "04-portal-india-1440.jpg");

  // Back to the globe, then the project ledger below the entry.
  await desk.evaluate(() => history.back());
  await desk.waitForFunction(() => window.Odyssey.getState().portalOpen === false, null, { timeout: 10000 });
  await wait(desk, 900);
  await desk.evaluate(() => {
    document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in"));
    const el = document.querySelector("#work");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 20);
  });
  await wait(desk, 800);
  await shot(desk, "05-home-project-ledger-1440.jpg", "home-ledger.jpg");

  // ---------- worlds: real heroes, CV, code viewer, simulator ----------
  await desk.goto(BASE + "/worlds/burundi.html", { waitUntil: "load" });
  await wait(desk, 1900);
  await revealAll(desk);
  await desk.evaluate(() => window.scrollTo(0, 0));
  await wait(desk, 300);
  await shot(desk, "06-world-burundi-1440.jpg", "world-burundi.jpg");
  await cleanWorld(desk, "#cv");
  await shot(desk, "07-burundi-cv-1440.jpg", "portfolio-cv.jpg");

  await desk.goto(BASE + "/worlds/india.html", { waitUntil: "load" });
  await wait(desk, 1900);
  await cleanWorld(desk, null);
  await shot(desk, "08-world-india-1440.jpg", "world-india.jpg");
  await cleanWorld(desk, "#flow");
  await shot(desk, "09-india-code-viewer-1440.jpg", "portfolio-india-code.jpg");

  await desk.goto(BASE + "/worlds/dubai.html", { waitUntil: "load" });
  await wait(desk, 1900);
  await cleanWorld(desk, null);
  await shot(desk, "10-world-dubai-1440.jpg", "world-dubai.jpg");

  await desk.goto(BASE + "/worlds/ethiopia.html", { waitUntil: "load" });
  await wait(desk, 1900);
  await cleanWorld(desk, null);
  await shot(desk, "11-world-ethiopia-1440.jpg", "world-ethiopia.jpg");

  await desk.goto(BASE + "/worlds/london.html", { waitUntil: "load" });
  await wait(desk, 1900);
  await cleanWorld(desk, null);
  await shot(desk, "12-world-london-1440.jpg", "world-london.jpg");
  await cleanWorld(desk, "#demo");
  await shot(desk, "13-london-capsule-sim-1440.jpg", "portfolio-london-sim.jpg");

  // Extra evidence shots (screenshots/ only, not committed previews)
  await desk.goto(BASE + "/worlds/ethiopia.html", { waitUntil: "load" });
  await wait(desk, 1700);
  await cleanWorld(desk, "#flow");
  await shot(desk, "14-ethiopia-code-viewer-1440.jpg");
  await desk.goto(BASE + "/worlds/india.html", { waitUntil: "load" });
  await wait(desk, 1700);
  await cleanWorld(desk, "#prototypes");
  await shot(desk, "15-india-prototypes-1440.jpg");
  await desk.goto(BASE + "/worlds/london.html", { waitUntil: "load" });
  await wait(desk, 1700);
  await cleanWorld(desk, "#specs");
  await shot(desk, "16-london-bom-1440.jpg");
  await desk.goto(BASE + "/worlds/burundi.html", { waitUntil: "load" });
  await wait(desk, 1700);
  await cleanWorld(desk, "#gallery");
  await shot(desk, "17-burundi-gallery-1440.jpg");
  await deskCtx.close();

  // ---------- mobile 390×844 ----------
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const mob = await mobCtx.newPage();
  await mob.goto(BASE + "/index.html", { waitUntil: "load" });
  await mob.waitForSelector('[data-map-stage][data-map-ready="true"]', { timeout: 20000 });
  await wait(mob, 2300);
  await mob.evaluate(() => { try { window.AtlasMap._instance.setAutoRotate(false); } catch (e) {} });
  await wait(mob, 250);
  await shot(mob, "18-mobile-entry-390.jpg", "mobile-entry.jpg");

  await mob.goto(BASE + "/worlds/burundi.html", { waitUntil: "load" });
  await wait(mob, 1900);
  await revealAll(mob);
  await mob.evaluate(() => window.scrollTo(0, 0));
  await wait(mob, 300);
  await shot(mob, "19-mobile-burundi-390.jpg", "mobile-burundi.jpg");
  await cleanWorld(mob, "#cv");
  await shot(mob, "20-mobile-cv-390.jpg", "mobile-cv.jpg");

  await mob.goto(BASE + "/worlds/india.html", { waitUntil: "load" });
  await wait(mob, 1800);
  await cleanWorld(mob, "#flow");
  await shot(mob, "21-mobile-india-code-390.jpg");
  await mob.goto(BASE + "/worlds/london.html", { waitUntil: "load" });
  await wait(mob, 1800);
  await cleanWorld(mob, "#demo");
  await shot(mob, "22-mobile-london-sim-390.jpg");
  await mobCtx.close();

  // Remove stale previews this run did not produce.
  for (const f of fs.readdirSync(PREVIEW)) {
    if (f.endsWith(".jpg") && !kept.has(f)) { fs.unlinkSync(path.join(PREVIEW, f)); console.log("removed stale preview", f); }
  }
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({ generatedAt: new Date().toISOString(), shots: manifest }, null, 2));
  console.log("done:", manifest.length, "shots,", kept.size, "previews");
} finally {
  await browser.close();
  if (started) started.kill();
}
