/* Static contract checks for The Moonlit Route — Round 4.
   Run: node _pipeline/tests/static-checks.mjs (or npm run test:static)
   No browser needed. Runtime behaviour is covered by the Playwright specs. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ORDER = ["burundi", "india", "dubai", "ethiopia", "london"];
const LABEL = { burundi: "Burundi", india: "India", dubai: "UAE", ethiopia: "Ethiopia", london: "UK" };
const NUM = { burundi: "01", india: "02", dubai: "03", ethiopia: "04", london: "05" };
const WORLDS = ORDER.map((id) => "worlds/" + id + ".html");
const PAGES = ["index.html", ...WORLDS];
const SKIP = new Set(["node_modules", ".git", "_pipeline", "workspace-guardrails", ".local", "playwright-report", "test-results"]);
const walk = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
};
const files = walk(ROOT);
const rel = (file) => path.relative(ROOT, file).replace(/\\/g, "/");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const htmlFiles = files.filter((f) => f.endsWith(".html")).map((f) => ({ file: f, path: rel(f), source: fs.readFileSync(f, "utf8"), stripped: fs.readFileSync(f, "utf8").replace(/<!--[\s\S]*?-->/g, "") }));
const jsFiles = files.filter((f) => f.endsWith(".js") && !f.includes("node_modules")).map((f) => ({ path: rel(f), source: fs.readFileSync(f, "utf8") }));
const rows = [];
const check = (name, fn) => {
  try { rows.push([name, true, fn() || ""]); }
  catch (error) { rows.push([name, false, error.message]); }
};
function stripTags(s) { return s.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); }
function loadTracks() { const ctx = { window: {} }; vm.runInNewContext(read("assets/data/tracks.js"), ctx, { timeout: 3000 }); return ctx.window.MOONLIT_TRACKS; }
function loadAtlas() { const ctx = { window: {} }; vm.runInNewContext(read("js/atlas-data.js"), ctx, { timeout: 3000 }); return ctx.window.ATLAS; }
function firstMatch(s, re, what) { const m = s.match(re); if (!m) throw Error("missing " + what); return m; }
function seq(s, re) { return [...s.matchAll(re)].map((m) => m[1]); }

check("required portfolio pages exist and the old standalone About/project pages are gone", () => {
  const missing = PAGES.filter((p) => !exists(p));
  if (missing.length) throw Error("missing: " + missing.join(", "));
  if (exists("about-burundi.html")) throw Error("about-burundi.html still exists");
  if (exists("projects")) throw Error("projects/ still exists");
  const html = files.filter((f) => f.endsWith(".html")).map(rel).sort();
  const expected = PAGES.slice().sort();
  if (JSON.stringify(html) !== JSON.stringify(expected)) throw Error("unexpected HTML pages: " + html.join(", "));
  return "6 pages: home + 5 portfolio worlds; old pages removed";
});

check("no ES-module scripts/imports; every script with src is classic + deferred", () => {
  const bad = [];
  for (const { path: p, source } of htmlFiles) {
    for (const m of source.matchAll(/<script\b[^>]*>/gi)) {
      const tag = m[0];
      if (/\.js["']/.test(tag) && !/\bsrc\s*=/.test(tag)) continue;
      if (/\bsrc\s*=/.test(tag)) {
        if (/\btype\s*=\s*["']?module/i.test(tag)) bad.push(p + ": module");
        else if (!/\bdefer\b/i.test(tag)) bad.push(p + ": not deferred: " + tag.slice(0, 60));
      }
    }
    if (p !== "index.html" && /<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?\S[\s\S]*?<\/script>/i.test(source.replace(/<script[^>]*>[\s\S]*?<\/script>/g, (m) => /src=/.test(m) ? "" : m))) { /* inline boot scripts allowed */ }
  }
  for (const { path: p, source } of jsFiles) {
    if (/^\s*(?:import|export)\s/m.test(source) || /\bimport\s*\(/.test(source)) bad.push(p + ": module syntax");
  }
  if (bad.length) throw Error(bad.slice(0, 8).join("; "));
  return "classic deferred scripts only";
});

check("no runtime third-party resources: local assets and no network fetch by the app", () => {
  const bad = [];
  for (const { path: p, source } of htmlFiles) {
    for (const m of source.matchAll(/<(?:script|img|video|audio|source|iframe|link)[^>]*?(?:src|href)=["']([^"']+)["']/gi)) {
      const url = m[1];
      if (/^https?:/i.test(url) && !/rel=["'](?:canonical|alternate)/i.test(m[0])) bad.push(p + " → " + url);
    }
  }
  for (const { path: p, source } of jsFiles) {
    if (/\bfetch\s*\(|XMLHttpRequest|new WebSocket|EventSource/.test(source)) bad.push(p + " network API");
  }
  const css = files.filter((f) => f.endsWith(".css"));
  for (const f of css) { const s = fs.readFileSync(f, "utf8"); if (/@import\s+(?:url\()?["']?https?:|url\(["']?https?:/i.test(s)) bad.push(rel(f) + " remote CSS url"); }
  if (bad.length) throw Error(bad.slice(0, 8).join("; "));
  return "no remote fonts, scripts, media or map fetch";
});

check("globe engine: orbit/zoom extension, embedded NASA texture and baked Natural Earth data", () => {
  const map = read("js/map.js");
  for (const k of ["orthographic", "WebGL", "flyToRegion", "zoomRange", "getStoryScreenPoint", "setAutoRotate", "canvas2d"]) if (!map.includes(k)) throw Error("map.js missing " + k);
  if (!/zoomRange:\s*\[\s*ZOOM_MIN\s*,\s*zoomMax\s*\]/.test(map) && !/ZOOM_MAX|zoomMax/.test(map)) throw Error("globe zoom range not extended");
  const tex = read("js/earth-textures.js");
  if (!tex.includes("data:image") || !tex.includes("EARTH_TEXTURES")) throw Error("embedded texture missing");
  const idx = read("index.html");
  if (idx.indexOf("/js/earth-textures.js") > idx.indexOf("/js/map.js")) throw Error("earth-textures must load before map.js");
  const ctx = { window: {} };
  vm.runInNewContext(read("assets/data/world-data.js"), ctx, { timeout: 5000 });
  const data = ctx.window.WORLD_ATLAS_DATA;
  const features = data && data.storyCountries && data.storyCountries.features ? data.storyCountries.features : [];
  const landShapes = data && data.land && data.land.counts ? data.land.counts.shapes : (data && data.land && data.land.geometry ? data.land.geometry.length : 0);
  if (!data || !data.land || features.length !== 5 || !data.countries || !landShapes) throw Error("world-data.js incomplete (features " + features.length + ", land " + landShapes + ")");
  return "WebGL sphere + flyToRegion + zoomRange + embedded Blue Marble + 5 story outlines";
});

check("all local href/src and CSS URLs resolve wherever they point", () => {
  const bad = [];
  for (const { path: p, source } of htmlFiles) {
    const dir = path.dirname(path.join(ROOT, p));
    for (const m of source.matchAll(/\b(?:href|src)=["']([^"'#]+)(?:#[^"']*)?["']/g)) {
      let u = m[1];
      if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(u)) continue;
      if (u.startsWith("/")) continue;
      if (!fs.existsSync(path.resolve(dir, decodeURIComponent(u)))) bad.push(p + " → " + u);
    }
  }
  for (const f of files.filter((f) => f.endsWith(".css"))) {
    const dir = path.dirname(f);
    for (const m of fs.readFileSync(f, "utf8").matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      let u = m[1];
      if (/^(data:|https?:|#|%23)/i.test(u)) continue;
      if (!fs.existsSync(path.resolve(dir, decodeURIComponent(u)))) bad.push(rel(f) + " → " + u);
    }
  }
  if (bad.length) throw Error(bad.slice(0, 10).join("; "));
  return "all local references resolve";
});

check("entry is now globe-first: no moon/fisher/rod/overture/cast hooks; zoom-in layer present", () => {
  const idx = read("index.html");
  for (const forbidden of ["data-overture", "data-enter=", "data-cast", "data-line=", "data-hook", "data-ripple", "data-departure", "data-skip-intro", "odyssey__moon", "rod-swing", "Enter the night", "Enter quietly", "Enter with sound", "cloud-bank"]) {
    if (idx.includes(forbidden)) throw Error("old opening hook still in index: " + forbidden);
  }
  for (const need of ['class="entry"', "data-map-stage", "data-map-canvas", "data-map-overlay", "data-globe-pin", "data-entry-start", "data-shore=", "data-entry-zoom", "data-zoom-image", "data-zoom-name", "data-zoom-sub", "data-zoom-cancel", "data-world-portal", "data-world-frame", "data-palette", "data-index-ledger"]) {
    if (!idx.includes(need)) throw Error("index missing " + need);
  }
  if ((idx.match(/data-shore=/g) || []).length !== 5) throw Error("expected 5 shore buttons");
  if ((idx.match(/data-globe-pin=/g) || []).length !== 5) throw Error("expected 5 globe pins");
  if ((idx.match(/<h1\b/g) || []).length !== 1) throw Error("index should have one h1");
  const od = read("js/odyssey.js");
  for (const k of ["beginEntryZoom", "flyToRegion", "data-entry-zoom", "is-zooming", "entry-zoom", "initHomeWorldLinks", "moonlit:scroll", "openWorldPortal"]) if (!od.includes(k)) throw Error("odyssey missing " + k);
  const css = read("css/entry.css");
  for (const k of [".entry__globe", ".entry__dock", ".entry-zoom", "entryCloudRush", "entryArrive", "is-zooming"]) if (!css.includes(k)) throw Error("entry.css missing " + k);
  return "globe-first entry + clouds/land zoom + portal hooks; old opening removed from HTML";
});

check("country order is Burundi → India → UAE → Ethiopia → UK everywhere", () => {
  const A = loadAtlas();
  if (JSON.stringify(A.regionOrder) !== JSON.stringify(ORDER)) throw Error("atlas order " + A.regionOrder.join(","));
  for (let i = 0; i < ORDER.length; i++) {
    const r = A.regions[ORDER[i]];
    if (r.label !== LABEL[ORDER[i]]) throw Error("region label " + ORDER[i] + " = " + r.label);
    if (String(r.number) !== NUM[ORDER[i]]) throw Error("region number " + ORDER[i] + " = " + r.number);
    if (!r.chapter.startsWith("worlds/" + ORDER[i] + ".html#")) throw Error("chapter path " + ORDER[i] + " = " + r.chapter);
  }
  const idx = read("index.html");
  const shoreOrder = seq(idx, /data-shore="([a-z]+)"/g);
  if (JSON.stringify(shoreOrder) !== JSON.stringify(ORDER)) throw Error("shore buttons: " + shoreOrder.join(","));
  const shoreNames = seq(idx, /<span class="entry-shore__name">([^<]+)<\/span>/g);
  if (JSON.stringify(shoreNames) !== JSON.stringify(ORDER.map((id) => LABEL[id]))) throw Error("shore names: " + shoreNames.join(","));
  const pinOrder = seq(idx, /data-globe-pin="([a-z]+)"/g);
  if (JSON.stringify(pinOrder) !== JSON.stringify(ORDER)) throw Error("pin order: " + pinOrder.join(","));
  const cardOrder = seq(idx, /shore-card shore-card--([a-z]+)/g);
  if (JSON.stringify(cardOrder) !== JSON.stringify(ORDER)) throw Error("world cards: " + cardOrder.join(","));
  const footOrder = seq(idx.slice(idx.indexOf('<nav class="footer-col" aria-label="Worlds">')), /href="\.\/worlds\/([a-z]+)\.html"/g).slice(0, 5);
  if (JSON.stringify(footOrder) !== JSON.stringify(ORDER)) throw Error("footer order: " + footOrder.join(","));
  for (let i = 0; i < ORDER.length; i++) {
    const id = ORDER[i];
    const s = read("worlds/" + id + ".html");
    const menu = seq(s.slice(s.indexOf('class="world-menu__list"'), s.indexOf('</ul>', s.indexOf('class="world-menu__list"'))), /href="([a-z]+)\.html"/g);
    if (JSON.stringify(menu) !== JSON.stringify(ORDER)) throw Error(id + " menu order: " + menu.join(","));
    const rail = seq(s.slice(s.indexOf('class="world-rail"')), /href="([a-z]+)\.html"/g).slice(0, 5);
    if (JSON.stringify(rail) !== JSON.stringify(ORDER)) throw Error(id + " rail order: " + rail.join(","));
    const prev = ORDER[(i + 4) % 5], next = ORDER[(i + 1) % 5];
    const pm = s.match(/pager-step--prev" href="([a-z]+)\.html"/);
    const nm = s.match(/pager-step--next" href="([a-z]+)\.html"/);
    if (!pm || pm[1] !== prev) throw Error(id + " prev = " + (pm && pm[1]) + " expected " + prev);
    if (!nm || nm[1] !== next) throw Error(id + " next = " + (nm && nm[1]) + " expected " + next);
  }
  const uk = read("worlds/london.html");
  if (!/I.m based in London now|I’m based in London now/i.test(uk)) throw Error("UK page does not say 'now based in London'");
  if (!uk.includes("Unit 4004")) throw Error("UK page missing flagship");
  return "region data, menu, rail, pager, cards, pins and footer all follow the new order";
});

check("Burundi is the About/CV page; Nyanza-Lac is home and Gitega is gone from site code", () => {
  const b = read("worlds/burundi.html");
  for (const k of ["Begin where", "the route begins.", 'id="about"', 'id="principles"', 'id="cv"', "data-print-cv", "pf-cv-sheet", "Pearson BTEC Level 4 HNC / HTQ in General Engineering", "UK Engineering Degree Apprenticeship", "Private STEM &amp; Economics Tutoring", "Nyanza-Lac", "github.com/2GHYT", "pf-cv-builds"]) {
    if (!b.includes(k)) throw Error("Burundi about/CV missing " + k);
  }
  for (const wrong of ["data-place-tab", "data-drum-widget", "data-print-widget", "data-pour-widget", "data-weather-widget"]) if (b.includes(wrong)) throw Error("old culture widget still in Burundi: " + wrong);
  for (const f of ["index.html", ...WORLDS, "js/atlas-data.js", "js/odyssey.js"]) if (/gitega/i.test(read(f))) throw Error("Gitega still in " + f);
  const about = read("index.html") + read("worlds/burundi.html");
  if (!about.includes("Home is Nyanza-Lac") && !about.includes("Home</span><strong>Nyanza-Lac")) throw Error("home line missing");
  if (!read("worlds/burundi.html").includes("Nyanza-Lac · Makamba Province")) throw Error("Nyanza-Lac home pill missing");
  return "About me + working principles + printable CV; Nyanza-Lac home; no Gitega / old culture widgets";
});

check("projects live inside India/UAE/Ethiopia/UK; old project chapters are folded in", () => {
  const india = read("worlds/india.html");
  for (const k of ["Signals that", 'id="work"', 'id="pinout"', 'id="flow"', 'id="prototypes"', "data-code-viewer", 'data-code-tab', "data-copy-code", "data-code-panel", "HC-SR04 TRIG", "Ultrasonic Proximity Traffic Light", "Joystick 4-Way PWM LED", "Joystick SG90 Servo", "16×2 LCD"]) if (!india.includes(k)) throw Error("India missing " + k);
  if ((india.match(/class="pf-proto"/g) || []).length !== 4) throw Error("India prototype shelf count wrong");
  const uae = read("worlds/dubai.html");
  for (const k of ["Systems before", 'id="work"', 'id="system"', 'id="architecture"', "Self-balancing", "Mechanical", "Actuation", "Sensing &amp; control", "Structure", "Software", "TBD", "Concept template only"]) if (!uae.includes(k)) throw Error("UAE missing " + k);
  const eth = read("worlds/ethiopia.html");
  for (const k of ["Small software,", 'id="work"', 'id="python"', 'id="godot"', "Python track", "Godot track", "data-code-viewer", "inventory.py", "player.gd", "Show the work"]) if (!eth.includes(k)) throw Error("Ethiopia missing " + k);
  if ((eth.match(/data-code-viewer/g) || []).length !== 2) throw Error("Ethiopia code viewers count wrong");
  const uk = read("worlds/london.html");
  for (const k of ["Quiet precision,", 'id="work"', 'id="rig"', 'id="specs"', 'id="demo"', "Unit 4004", "data-capsule-sim", "Interactive Schematic Demo — not lab data", 'data-sim-action="good"', 'data-sim-action="defect"', 'data-sim-action="auto"', 'data-sim-action="reset"', "300 mm × 200 mm", "Elegoo UNO R3", "Samsung Galaxy A25", "London, UK"]) if (!uk.includes(k)) throw Error("UK missing " + k);
  for (const id of ["india", "dubai", "ethiopia", "london"]) {
    const s = read("worlds/" + id + ".html");
    if (!s.includes("burundi.html#about") || !s.includes("burundi.html#cv")) throw Error(id + " missing link to Burundi about/CV");
    if (!s.includes('class="pf-cta-band"')) throw Error(id + " missing About CTA band");
  }
  const A = loadAtlas();
  if (A.projects.length !== 4) throw Error("project ledger count " + A.projects.length);
  for (const p of A.projects) if (!p.chapter.startsWith("worlds/") || !p.chapter.includes("#work")) throw Error("project chapter not in world: " + p.chapter);
  if (JSON.stringify(A.projects.map((p) => p.region)) !== JSON.stringify(["india", "dubai", "ethiopia", "london"])) throw Error("project regions/order: " + A.projects.map((p) => p.region).join(","));
  const idx = read("index.html");
  if (/about-burundi|projects\//.test(idx)) throw Error("index still links/refers to removed pages");
  for (const f of ["js/odyssey.js", ...WORLDS, "index.html"]) if (/about-burundi\.html|projects\/[a-z-]+\.html/.test(read(f))) throw Error("stale removed-page link in " + f + "");
  return "India (Arduino/code/prototypes), UAE (architecture), Ethiopia (Python/Godot), UK (Unit 4004 + BOM + live sim)";
});

check("real photography: 29 WebP files used, 22 gallery frames, 5 heroes, 2 posters; every world has credits", () => {
  const worldImgs = fs.readdirSync(path.join(ROOT, "assets/images/worlds")).filter((f) => f.endsWith(".webp")).sort();
  if (worldImgs.length !== 29) throw Error("world images = " + worldImgs.length + ", expected 29");
  const all = new Set();
  let galleries = 0;
  for (const id of ORDER) {
    const s = read("worlds/" + id + ".html");
    const photos = (s.match(/class="wh-photo/g) || []).length;
    if (photos !== 1) throw Error(id + " hero photos = " + photos);
    const g = (s.match(/class="gallery-item /g) || []).length;
    galleries += g;
    if (g !== (id === "india" || id === "london" ? 5 : 4)) throw Error(id + " gallery frames = " + g);
    for (const m of s.matchAll(/(?:src|poster)="\.\.\/assets\/images\/worlds\/([a-z0-9-]+\.webp)"/g)) all.add(m[1]);
    if (!s.includes("hero-photo-credit")) throw Error(id + " missing hero credit");
    if (!s.includes("gallery-note")) throw Error(id + " missing gallery note");
    if (!s.includes("pf-credit-section")) throw Error(id + " missing credits section");
    if (s.includes("$1")) throw Error(id + " contains $1 replacement artifact");
  }
  if (galleries !== 22) throw Error("gallery total " + galleries);
  const missing = [...all].filter((f) => !exists("assets/images/worlds/" + f));
  if (missing.length) throw Error("missing files: " + missing.join(","));
  const unused = worldImgs.filter((f) => !all.has(f));
  if (unused.length) throw Error("unused world images: " + unused.join(","));
  const credits = read("assets/images/worlds/CREDITS.md");
  for (const f of worldImgs) if (!credits.includes(f)) throw Error("CREDITS.md missing " + f);
  for (const bad of ["Gargiekulkarni", "DiscoA340", "Radosław Botev", "Tanganyika du soir"]) if (credits.includes(bad)) throw Error("stale photo credit " + bad);
  if (!credits.includes("Wander-earth") || !credits.includes("Dlloyd")) throw Error("video poster credits missing");
  return "29 used photos (5 hero + 22 gallery + 2 posters), all credited; artifacts clean";
});

check("real video: six active loops incl. the two new owner-directed YouTube hero films", () => {
  const vids = fs.readdirSync(path.join(ROOT, "assets/video")).filter((f) => f.endsWith(".mp4")).sort();
  const expected = ["burundi-hero.mp4", "dubai-hero.mp4", "ethiopia-coffee.mp4", "india-hawa.mp4", "india-hero.mp4", "london-waves.mp4"];
  if (JSON.stringify(vids) !== JSON.stringify(expected)) throw Error("videos: " + vids.join(","));
  for (const f of vids) if (fs.statSync(path.join(ROOT, "assets/video", f)).size < 500_000) throw Error("suspiciously small video " + f);
  const b = read("worlds/burundi.html");
  const i = read("worlds/india.html");
  if (!b.includes("../assets/video/burundi-hero.mp4")) throw Error("Burundi hero video not wired");
  if (!i.includes("../assets/video/india-hero.mp4")) throw Error("India hero video not wired");
  if (!b.includes("https://www.youtube.com/watch?v=G_MzoSPMi08")) throw Error("Burundi YouTube source missing");
  if (!i.includes("https://www.youtube.com/watch?v=35npVaFGHMY")) throw Error("India YouTube source missing");
  if (/Tanganyika_du_soir|Rumonge/.test(b)) throw Error("old Burundi video reference still on page");
  for (const id of ORDER) { const s = read("worlds/" + id + ".html"); if (!/<video\b/.test(s)) throw Error(id + " has no video"); }
  const vc = read("assets/video/CREDITS.md");
  for (const k of ["G_MzoSPMi08", "35npVaFGHMY", "not an open licence", "Jean-Baptiste Ponzo", "Hugo Moussy", "Six muted"]) if (!vc.toLowerCase().includes(k.toLowerCase())) throw Error("video credits missing " + k);
  return "6 MP4 loops · Burundi + India YouTube heroes wired and credited · no old Rumonge reference";
});

check("score: five recordings / six themes, user-directed sources, every file present, quiet background cap", () => {
  const T = loadTracks();
  const ids = ["moon", "burundi", "india", "dubai", "ethiopia", "london"];
  const files = new Set();
  for (const id of ids) {
    const t = T[id]; if (!t) throw Error("missing theme " + id);
    if (!t.file || !exists("assets/audio/" + t.file)) throw Error(id + " missing file " + (t && t.file));
    files.add(t.file);
    if (!/^https:\/\/www\.youtube\.com\/watch\?v=/.test(t.source || "")) throw Error(id + " source not YouTube: " + t.source);
    if (/CC BY|CC0|Public domain/i.test(t.licence || "")) throw Error(id + " mislabelled open licence: " + t.licence);
    if (!/YouTube|owner/i.test(t.licence || "")) throw Error(id + " missing rights caveat");
    if (!(t.volume <= 0.3)) throw Error(id + " volume too loud: " + t.volume);
    if (!t.creditShort || !t.title || !t.artist || !t.note) throw Error(id + " incomplete metadata");
  }
  if (T.moon.file !== "iwacu.mp3" || T.burundi.file !== "iwacu.mp3") throw Error("moon/burundi should share iwacu.mp3");
  if (files.size !== 5) throw Error("expected 5 distinct files, got " + files.size);
  const want = { moon: "fJXvN0RL7qw", india: "CnVKrQdCzNc", dubai: "gvrbMN6aifM", ethiopia: "CaBHVdhZ9ng", london: "9ZKb3DyOICI" };
  for (const [id, v] of Object.entries(want)) if (!T[id].source.includes(v)) throw Error(id + " wrong YouTube id");
  const mp3 = fs.readdirSync(path.join(ROOT, "assets/audio")).filter((f) => f.endsWith(".mp3")).sort();
  if (JSON.stringify(mp3) !== JSON.stringify(["ethiopia-beset.mp3", "india-classical.mp3", "iwacu.mp3", "uae-oud.mp3", "uk-countryside.mp3"])) throw Error("audio dir: " + mp3.join(","));
  const m = read("js/music.js");
  if (!/TARGET_VOLUME\s*=\s*0\.27/.test(m)) throw Error("music.js background cap not 0.27");
  if (!/Math\.min\([^\n]*TARGET_VOLUME/.test(m)) throw Error("music.js does not cap per-track volume");
  if (!m.includes("Same recording used by two themes")) throw Error("music.js same-file alias missing");
  const ac = read("assets/audio/CREDITS.md");
  for (const k of ["Iwacu", "Poyo Niko", "Divine Rhythms Ai3", "Vagrant Verse Licensing", "Derash Commission Agent", "NOAVRATONE", "0.28", "0.26"]) if (!ac.includes(k)) throw Error("audio credits missing " + k);
  if (!/not.{0,12}open.licen/i.test(ac)) throw Error("audio credits missing rights caveat");
  return "6 themes → 5 MP3s (iwacu shared by entry+Burundi), YouTube rights honest, volume ≤0.27";
});

check("always-on score UX: no mute/quiet choice anywhere; score indicator + nudge only on direct links", () => {
  for (const { path: p, source } of htmlFiles) {
    if (/data-sound-toggle|data-sound-label|Enter quietly|Enter with sound|Sound off|Hear this world/.test(source)) throw Error("optional-sound UI in " + p);
  }
  const idx = read("index.html");
  if (!idx.includes("data-score-indicator") || !idx.includes("data-score-label")) throw Error("index missing score indicator");
  if (!idx.includes("score-chip")) throw Error("index missing score chip");
  if (!idx.includes("sound starts on first touch")) throw Error("entry does not state sound starts on first touch");
  const css = read("css/entry.css");
  if (!css.includes("body.home-page .music-nudge { display: none !important; }")) throw Error("home should hide the redundant nudge (entry hint + first touch cover it)");
  for (const id of ORDER) {
    const s = read("worlds/" + id + ".html");
    if (!s.includes("data-score-indicator")) throw Error(id + " missing score indicator");
    if (!s.includes("Recorded score · always on")) throw Error(id + " missing always-on note");
    for (const f of ["../assets/data/tracks.js", "../js/music.js", "../js/soundscape.js", "../js/story-ui.js", "../js/world.js", "../js/portfolio.js", "../css/portfolio.css"]) if (!s.includes(f)) throw Error(id + " missing " + f);
  }
  if (!idx.includes("./assets/data/tracks.js") || !idx.includes("./js/music.js")) throw Error("index does not load score modules");
  return "single non-interactive score indicator; no toggle/quiet mode; worlds carry the always-on path";
});

check("embedded-world music bridge + deep-link scrolling are wired", () => {
  const m = read("js/music.js");
  for (const k of ["Embedded world", "moonlit:world-theme", "moonlit:world-ready", "embedded: true"]) if (!m.includes(k)) throw Error("music.js missing " + k);
  const w = read("js/world.js");
  for (const k of ["initEmbedBridge", "moonlit:link", "moonlit:scroll", "moonlit:focus-main"]) if (!w.includes(k)) throw Error("world.js missing " + k);
  const od = read("js/odyssey.js");
  for (const k of ["loadPortalFrame", "contentWindow.location.replace", "switchPortalWorld", "pushWorldHistory", "routeWorldHref", "worldTargetFromHref", "pendingPortalHash", "sendPortalScroll"]) if (!od.includes(k)) throw Error("odyssey missing " + k);
  if (!read("worlds/london.html").includes("../js/capsule-sim.js")) throw Error("London world does not load capsule-sim.js");
  if (!read("worlds/india.html").includes("../js/portfolio.js") || !read("worlds/burundi.html").includes("../js/portfolio.js")) throw Error("portfolio.js missing from worlds");
  if (!read("css/portfolio.css").includes("@media print")) throw Error("portfolio.css print rules missing");
  return "embedded music proxy, link relay, hashes, scroll-to-section and CAPTURE print wiring present";
});

check("bio verbatim, local CV truth, credits and docs anchors stay consistent", () => {
  const bio = "Living from Burundi to India, Dubai, and London taught me how to adapt to anything. That journey shapes how I see the world and everything I build.";
  for (const p of ["index.html", ...WORLDS]) if (!read(p).includes(bio)) throw Error("bio missing in " + p);
  const b = read("worlds/burundi.html");
  for (const k of ["Draft CV", "school name", "dates and grades", "no measured performance is claimed"]) if (!b.includes(k)) throw Error("CV placeholder/honesty missing: " + k);
  for (const p of ["README.md", "ASSETS.md", "VERIFICATION.md", "assets/audio/CREDITS.md", "assets/video/CREDITS.md", "assets/images/worlds/CREDITS.md", "_pipeline/tests/README.md"]) if (!exists(p)) throw Error("doc missing " + p);
  const readme = read("README.md");
  for (const k of ["Burundi → India → UAE → Ethiopia → UK", "Google-Earth", "29", "YouTube"]) if (!readme.includes(k)) throw Error("README needs update: " + k);
  return "bio on 6 pages; CV placeholders visible; docs linkable";
});

const width = Math.max(...rows.map((r) => r[0].length));
console.log("\nRESULT".padEnd(8) + "CHECK".padEnd(width + 2) + "DETAIL");
for (const [name, ok, detail] of rows) console.log((ok ? "PASS" : "FAIL").padEnd(8) + name.padEnd(width + 2) + detail);
const failed = rows.filter((r) => !r[1]).length;
console.log("\n" + (rows.length - failed) + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
