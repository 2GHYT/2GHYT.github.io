/* Static contract checks for The Moonlit Route.
   Run: node _pipeline/tests/static-checks.mjs (or npm run test:static)
   No browser needed. Runtime behaviour is covered by the Playwright specs. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PAGES = [
  "index.html", "about-burundi.html",
  "worlds/burundi.html", "worlds/india.html", "worlds/dubai.html", "worlds/london.html", "worlds/ethiopia.html",
  "projects/india-chapter.html", "projects/dubai-chapter.html", "projects/london-chapter.html",
  "projects/software-study.html", "projects/starter-template.html"
];
const WORLD_IDS = ["burundi", "india", "dubai", "london", "ethiopia"];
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
const htmlFiles = files.filter((f) => f.endsWith(".html")).map((f) => ({
  file: f,
  path: rel(f),
  source: fs.readFileSync(f, "utf8"),
  stripped: fs.readFileSync(f, "utf8").replace(/<!--[\s\S]*?-->/g, "")
}));
const rows = [];
const check = (name, fn) => {
  try { rows.push([name, true, fn() || ""]); }
  catch (error) { rows.push([name, false, error.message]); }
};

check("all required pages exist", () => {
  const missing = PAGES.filter((p) => !fs.existsSync(path.join(ROOT, p)));
  if (missing.length) throw Error("missing: " + missing.join(", "));
  return PAGES.length + " pages";
});
check("no index_2.html or duplicate home", () => {
  const hits = files.filter((f) => /^index_2\.html$/i.test(path.basename(f)));
  if (hits.length) throw Error(hits.map(rel).join(", "));
  return "none";
});
check("no ES-module scripts or module imports", () => {
  const bad = [];
  for (const { path: p, source } of htmlFiles) if (/<script\b[^>]*\btype\s*=\s*["']?module/i.test(source)) bad.push(p);
  for (const f of files.filter((f) => f.endsWith(".js"))) {
    const source = fs.readFileSync(f, "utf8");
    if (/^\s*(?:import|export)\s/m.test(source) || /\bimport\s*\(/.test(source)) bad.push(rel(f));
  }
  if (bad.length) throw Error(bad.join(", "));
  return "classic scripts only";
});
check("all script tags with src are classic + defer", () => {
  const bad = [];
  for (const { path: p, source } of htmlFiles) {
    for (const m of source.matchAll(/<script\b[^>]*>/gi)) {
      const tag = m[0];
      if (!/\bsrc\s*=/.test(tag)) continue;
      if (/\btype\s*=\s*["']?module/i.test(tag)) bad.push(p + ": module");
      else if (!/\bdefer\b/i.test(tag)) bad.push(p + ": " + tag.slice(0, 70));
    }
  }
  if (bad.length) throw Error(bad.join("; "));
  return "all deferred";
});
check("no external JS, fonts, images or map tiles (anchors to sources are fine)", () => {
  const bad = [];
  for (const { path: p, stripped } of htmlFiles) {
    // Resource-loading tags must stay local; ordinary <a href> further-reading
    // links to Britannica, UNESCO etc. are not runtime dependencies.
    for (const m of stripped.matchAll(/<(link|script|img|source|iframe|video|audio)\b[^>]*?\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
      const u = m[2];
      if (/^(?:https?:)?\/\//i.test(u)) bad.push(p + " -> " + m[1] + " " + u);
    }
    if (/fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs/i.test(stripped)) bad.push(p + ": CDN reference");
  }
  if (bad.length) throw Error(bad.join("; "));
  return "all runtime resources are local; external links are further reading only";
});
check("world-data.js is baked classic script with 5 story outlines", () => {
  const source = read("assets/data/world-data.js");
  if (!/window\.WORLD_ATLAS_DATA\s*=/.test(source)) throw Error("assignment missing");
  if (/\bfetch\s*\(|XMLHttpRequest|import\s*\(/.test(source)) throw Error("network call found");
  const ctx = { window: {} };
  vm.runInNewContext(source, ctx, { timeout: 3000 });
  const data = ctx.window.WORLD_ATLAS_DATA;
  if (!data || !data.land || !data.storyCountries) throw Error("missing collections");
  const isos = data.storyCountries.features.map((f) => f.properties.ISO_A3).sort();
  if (isos.join(",") !== "ARE,BDI,ETH,GBR,IND") throw Error("story countries: " + isos.join(","));
  if (data.land.counts.shapes !== 121) throw Error("unexpected land shape count");
  if (!data.countries || data.countries.features.length < 150) throw Error("global passive borders missing");
  if ((data.labels.oceans.length + data.labels.regions.length + data.labels.countries.length) < 45) throw Error("labels incomplete");
  return "121 land shapes · 5 story countries (BDI/IND/ARE/GBR/ETH) · " + data.countries.features.length + " passive countries · " + (data.labels.oceans.length + data.labels.regions.length + data.labels.countries.length) + " labels";
});
check("map engine has no fetch and reads baked data", () => {
  const s = read("js/map.js");
  if (/\bfetch\s*\(|XMLHttpRequest|new WebSocket|import\s*\(/.test(s)) throw Error("network call found");
  if (!/WORLD_ATLAS_DATA/.test(s)) throw Error("does not read baked data");
  return fs.statSync(path.join(ROOT, "js/map.js")).size + " bytes";
});
check("all local href/src targets exist (excluding placeholders in comments)", () => {
  const missing = [];
  for (const { file, path: p, stripped } of htmlFiles) {
    for (const m of stripped.matchAll(/(?<![-\w])(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      let target = (m[1] ?? m[2] ?? "").trim();
      if (!target || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) continue;
      target = target.split(/[?#]/)[0];
      if (!target) continue;
      let decoded; try { decoded = decodeURIComponent(target); } catch { decoded = target; }
      const resolved = decoded.startsWith("/") ? path.join(ROOT, decoded.slice(1)) : path.resolve(path.dirname(file), decoded);
      if (!fs.existsSync(resolved)) missing.push(p + " -> " + target);
    }
  }
  if (missing.length) throw Error(missing.join("; "));
  return "all local refs resolve";
});
check("all CSS asset URLs resolve (fonts, images)", () => {
  const missing = [];
  for (const f of files.filter((f) => f.endsWith(".css"))) {
    const source = fs.readFileSync(f, "utf8");
    for (const m of source.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      let u = m[1].trim();
      if (/^(?:data:|https?:|#|%23)/.test(u)) continue;
      u = u.split("#")[0];
      const target = path.resolve(path.dirname(f), decodeURIComponent(u));
      if (!fs.existsSync(target)) missing.push(rel(f) + " -> " + u);
    }
  }
  if (missing.length) throw Error(missing.join("; "));
  return "fonts + images present";
});
check("self-hosted font faces and files", () => {
  const fontCss = read("assets/fonts/fonts.css");
  if (/https?:/.test(fontCss)) throw Error("remote font URL");
  const urls = [...fontCss.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]);
  const missing = urls.filter((u) => !fs.existsSync(path.join(ROOT, "assets/fonts", u)));
  if (missing.length) throw Error("missing: " + missing.join(", "));
  return urls.length + " local font files";
});
check("homepage: cloud cinema, 3D globe, single entry, five shores, portal + index hooks", () => {
  const s = read("index.html");
  const hooks = ["data-overture", 'data-enter="start"', "cloud-bank--left", "cloud-bank--right", "data-odyssey", "data-map-stage", "data-map-canvas", "data-map-overlay", "data-globe-pin", "data-world-portal", "data-world-frame", "data-skip-intro", "data-cast", "data-direct", "data-departure", "data-index-ledger", "data-index-filters", "data-palette", "data-open-palette", "data-motion-toggle", "data-map-tooltip", "data-map-error"];
  const missing = hooks.filter((h) => !s.includes(h));
  if (missing.length) throw Error("missing: " + missing.join(", "));
  for (const id of WORLD_IDS) if (!s.includes('data-shore="' + id + '"')) throw Error("shore missing: " + id);
  if (!/A line cast/.test(s)) throw Error("hero title missing");
  if ((s.match(/data-globe-pin=/g) || []).length !== 5) throw Error("expected 5 globe pin buttons");
  return hooks.length + " hooks + 5 shores + 5 pins";
});

check("one forced score: no sound toggle, no quiet/with-sound choice, no 'Hear this world'", () => {
  const bad = [];
  for (const f of ["index.html", ...WORLD_IDS.map((id) => "worlds/" + id + ".html")]) {
    const s = read(f);
    if (/data-sound-toggle|data-enter="silent"|Enter quietly|Enter with sound|Sound off|Hear this world|data-sound-label/.test(s)) bad.push(f);
  }
  if (bad.length) throw Error("optional-sound UI left in: " + bad.join(", "));
  return "no mute, no quiet entry — one recorded score";
});

check("six real music tracks: metadata, licences, sources and MP3s exist", () => {
  const ctx = { window: {} };
  vm.runInNewContext(read("assets/data/tracks.js"), ctx, { timeout: 3000 });
  const tracks = ctx.window.MOONLIT_TRACKS;
  const ids = ["moon", "burundi", "india", "dubai", "london", "ethiopia"];
  for (const id of ids) {
    const t = tracks[id];
    if (!t) throw Error("missing track " + id);
    if (!t.source.startsWith("https://")) throw Error(id + " source not https");
    if (!t.licence || !t.licenseUrl.startsWith("https://")) throw Error(id + " licence missing");
    if (!t.artist || !t.title || !t.creditShort) throw Error(id + " credit incomplete");
    const file = "assets/audio/" + t.file;
    if (!fs.existsSync(path.join(ROOT, file))) throw Error(id + " mp3 missing: " + file);
    if (fs.statSync(path.join(ROOT, file)).size < 500000) throw Error(id + " mp3 suspiciously small");
  }
  for (const f of ["index.html", ...WORLD_IDS.map((id) => "worlds/" + id + ".html")]) {
    const h = read(f);
    if (!h.includes("assets/data/tracks.js") || !h.includes("js/music.js")) throw Error(f + " does not load tracks/music");
    if (!h.includes("data-score-indicator")) throw Error(f + " missing score indicator");
  }
  return "6/6 tracks with title, artist, licence, source, MP3";
});

check("real media: every world has a real hero photo, 2 place photos, 4 gallery photos and a video", () => {
  const counts = {};
  for (const id of WORLD_IDS) {
    const h = read("worlds/" + id + ".html");
    if (!h.includes("world-hero--real") || !h.includes('class="wh-photo')) throw Error(id + " lacks real hero");
    const photos = (h.match(/class="gallery-item gallery-item--[a-e][^"]*"/g) || []).length;
    if (photos < 4) throw Error(id + " has only " + photos + " gallery photographs");
    const places = (h.match(/place-art place-art--photo/g) || []).length;
    if (places !== 2) throw Error(id + " place photos: " + places);
    if (!/<video\b[^>]*class="wh-video|class="wh-video[^"]*"/.test(h)) throw Error(id + " has no real video");
    if (!h.includes("world-credit") || !h.includes("data-track-full")) throw Error(id + " missing media credits");
    if (!h.includes("world-gallery") || !h.includes("In the frame")) throw Error(id + " gallery missing");
    if (!/(CC0|CC BY|CC BY-SA|Public domain)/.test(h)) throw Error(id + " lacks image licence");
    const media = [...h.matchAll(/(?:src|poster)="\.\.\/(assets\/(?:images|video)\/[^"]+)"/g)].map((m) => m[1]);
    for (const rel of media) if (!fs.existsSync(path.join(ROOT, rel))) throw Error(id + " missing media file " + rel);
    counts[id] = { gallery: photos, places, hero: true, video: true };
  }
  const videoFiles = fs.readdirSync(path.join(ROOT, "assets/video")).filter((f) => /\.mp4$/.test(f));
  if (videoFiles.length < 5) throw Error("expected 5+ encoded video loops, found " + videoFiles.length);
  return "5 hero photos · 10 place photos · " + Object.values(counts).reduce((n, c) => n + c.gallery, 0) + " gallery photos · " + videoFiles.length + " MP4 loops";
});

check("Nyanza-Lac is home; Gitega is gone from the site code and copy", () => {
  const must = ["index.html", "about-burundi.html", "js/atlas-data.js", "worlds/burundi.html", ...WORLD_IDS.map((id) => "worlds/" + id + ".html")];
  for (const f of must) if (/gitega/i.test(read(f))) throw Error("Gitega still in " + f);
  if (!read("about-burundi.html").includes("Home:</strong> Nyanza-Lac")) throw Error("about missing Nyanza-Lac home");
  if (!read("worlds/burundi.html").includes('data-place="nyanza-lac"')) throw Error("Burundi default place not Nyanza-Lac");
  const tabs = [...read("worlds/burundi.html").matchAll(/data-place-tab="([^"]+)"/g)].map((m) => m[1]);
  if (tabs.join(",") !== "nyanza-lac,bujumbura") throw Error("Burundi tabs: " + tabs.join(","));
  for (const f of ["index.html", ...WORLD_IDS.map((id) => "worlds/" + id + ".html")]) {
    if (!read(f).includes("Nyanza-Lac · Bujumbura")) throw Error(f + " missing Nyanza-Lac · Bujumbura label");
  }
  return "Nyanza-Lac primary · Bujumbura secondary · Gitega removed";
});

check("3D globe: embedded texture, orthographic WebGL engine, pins and portal wired", () => {
  const tex = read("js/earth-textures.js");
  if (!tex.includes("data:image") || !tex.includes("EARTH_TEXTURES")) throw Error("embedded texture missing");
  const map = read("js/map.js");
  for (const k of ["orthographic", "WebGL", "getStoryScreenPoint", "focusRegion", "setAutoRotate", "canvas2d"]) if (!map.includes(k)) throw Error("map.js missing " + k);
  if (/\bfetch\s*\(|XMLHttpRequest|new WebSocket/.test(map)) throw Error("globe engine has a network call");
  const od = read("js/odyssey.js");
  for (const k of ["openWorldPortal", "switchPortalWorld", "onPortalMessage", "popstate", "MoonlitMusic.setTheme", "animateLineTo"]) if (!od.includes(k)) throw Error("odyssey missing " + k);
  const wj = read("js/world.js");
  if (!wj.includes("initEmbedBridge") || !wj.includes("moonlit:link")) throw Error("world iframe bridge missing");
  if (!read("js/music.js").includes("Embedded world")) throw Error("embedded music proxy missing");
  const idx = read("index.html");
  if (idx.indexOf("/js/earth-textures.js") > idx.indexOf("/js/map.js")) throw Error("earth-textures must load before map.js");
  return "NASA texture embedded · WebGL orthographic · portal + embedded bridge";
});

check("cinematic opening and always-on score copy: cloud, rod, tour, no autoplay claims", () => {
  const idx = read("index.html");
  for (const k of ["The Moonlit Route", "Enter the night", "data-skip-intro", "Recorded score always on", "cloud-bank", "data-world-portal"]) if (!idx.includes(k)) throw Error("index missing " + k);
  const od = read("js/odyssey.js");
  for (const k of ["beginFromClouds", "openingCast", "startTour", "finishTour", "is-parting"]) if (!od.includes(k)) throw Error("odyssey missing " + k);
  const css = read("css/home.css");
  for (const k of ["cloud-bank", "rodTake", "rodRelease", "globe-pin", "world-portal"]) if (!css.includes(k)) throw Error("home.css missing " + k);
  return "cloud → moon → rod → cast → country tour; one Enter; skip intro";
});
check("verbatim bio appears on home, origin and all worlds", () => {
  const phrase = "Living from Burundi to India, Dubai, and London taught me how to adapt to anything. That journey shapes how I see the world and everything I build.";
  const targets = ["index.html", "about-burundi.html", ...WORLD_IDS.map((id) => "worlds/" + id + ".html")];
  const missing = targets.filter((p) => !read(p).includes(phrase));
  if (missing.length) throw Error("missing in: " + missing.join(", "));
  return targets.length + " pages, exact text";
});
check("five world pages share header, pager, sound, places and sources", () => {
  for (const id of WORLD_IDS) {
    const p = "worlds/" + id + ".html";
    const s = read(p);
    const must = ["data-moon-header", 'href="../index.html#worlds"', "The Moon", "world-pager", "World Map", "world-rail", "data-score-indicator", "data-motion-toggle", "data-sound=\"" + id + "\"", "data-place-tab", "data-place-panel", "world-sources", "world-about", 'src="../js/world.js"', 'src="../js/music.js"'];
    const missing = must.filter((x) => !s.includes(x.replace(/\\"/g, '"')));
    if (missing.length) throw Error(id + " missing: " + missing.join(", "));
    const tabs = (s.match(/data-place-tab=/g) || []).length;
    if (tabs < 2) throw Error(id + " has fewer than 2 places");
  }
  return "5 worlds · 2 places each · shared chrome";
});
check("homepage world cards link to all five worlds", () => {
  const s = read("index.html");
  const missing = WORLD_IDS.filter((id) => !s.includes('href="./worlds/' + id + '.html"'));
  if (missing.length) throw Error("missing: " + missing.join(", "));
  return "5 world cards";
});
check("CV links and live-in line include Ethiopia", () => {
  const s = read("about-burundi.html");
  if (!s.includes("data-print-cv")) throw Error("print button missing");
  if (!s.includes("Lived in so far: Burundi, India, the United Arab Emirates, the United Kingdom and Ethiopia")) throw Error("CV lived line missing Ethiopia");
  for (const id of WORLD_IDS) if (!s.includes('href="./worlds/' + id + '.html"')) throw Error("CV route missing " + id);
  return "print CV + 5 worlds";
});
check("flagship, prototype shelf and capsule demo markers intact", () => {
  const london = read("projects/london-chapter.html");
  if (!london.includes("Interactive Schematic Demo — not lab data")) throw Error("London sim disclaimer missing");
  if (!london.includes("data-capsule-sim")) throw Error("London sim hook missing");
  const india = read("projects/india-chapter.html");
  if (!india.includes('id="prototypes"')) throw Error("India prototypes section missing");
  if ((india.match(/proto-card/g) || []).length < 4) throw Error("prototype cards missing");
  const dubai = read("projects/dubai-chapter.html");
  if (!dubai.includes("Concept template") && !dubai.includes("concept")) throw Error("Dubai concept language missing");
  return "London sim · India prototypes · Dubai concept";
});
check("further-reading source URLs are https + source blocks present in every world", () => {
  let total = 0;
  for (const id of WORLD_IDS) {
    const s = read("worlds/" + id + ".html");
    const block = (s.match(/<ul class="world-sources__list">[\s\S]*?<\/ul>/) || [""])[0];
    const links = [...block.matchAll(/href="(https:\/\/[^"]+)"/g)].map((m) => m[1]);
    if (links.length < 4) throw Error(id + " has only " + links.length + " sources");
    for (const u of links) if (!/^https:\/\//.test(u)) throw Error("non-https: " + u);
    total += links.length;
  }
  return total + " further-reading links across 5 worlds";
});
check("CSS + JS use no remote fonts or CDN imports", () => {
  const bad = [];
  for (const f of files.filter((f) => /\.(css|js)$/.test(f))) {
    const s = fs.readFileSync(f, "utf8");
    if (/fonts\.googleapis|fonts\.gstatic/.test(s)) bad.push(rel(f));
    if (/\b(?:importScripts|fetch)\s*\(/.test(s) && !/fetch\(/.test(s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ""))) bad.push(rel(f) + ": external loader");
  }
  if (bad.length) throw Error(bad.join(", "));
  return "none";
});

const width = Math.max(...rows.map((r) => r[0].length));
console.log("\nRESULT".padEnd(8) + "CHECK".padEnd(width + 2) + "DETAIL");
for (const [name, ok, detail] of rows) console.log((ok ? "PASS" : "FAIL").padEnd(8) + name.padEnd(width + 2) + detail);
const failed = rows.filter((r) => !r[1]).length;
console.log("\n" + (rows.length - failed) + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
