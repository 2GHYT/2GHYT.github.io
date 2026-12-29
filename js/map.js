/* ==========================================================================
   The Moonlit Route — 3D globe engine
   --------------------------------------------------------------------------
   Classic script. No modules, no build step, no runtime network requests.
   Replaces the old flat circular atlas with a real orthographic WebGL globe.
   Round 4 (v3.0.0): deep zoom 0.7–5.0× (4.2× compact), cursor-anchored wheel,
   double-click/tap dive, Shift/right-drag + two-finger pan, cinematic
   flyToRegion({zoom,pan,duration}), animated procedural clouds, 4096×2048
   Blue Marble, stronger warm sun-side atmosphere.

     • NASA Blue Marble 2002 day map (4096×2048) + an original procedural cloud
       map, embedded as data URLs in earth-textures.js — no runtime network.
     • Per-pixel spherical lighting, ocean specular sheen, two drifting cloud
       layers, orange/gold limb atmosphere and an outer sun-side halo — all in
       one full-screen fragment shader.
     • Country borders, a subtle graticule, coastlines and story-country fills
       are baked into an equirectangular overlay texture from WORLD_ATLAS_DATA
       at init; per-country masks add active/hover glow; the overlay gently
       fades at deep zoom so high-resolution Earth detail leads.
     • A 2D overlay canvas (supplied as [data-map-overlay] or created) draws
       great-circle route threads and cartographic labels.
     • DOM story pins ([data-globe-pin]) are positioned over the globe each
       frame; direct country hit-testing uses inverse orthographic maths.
     • Drag + inertia, anchored wheel/pinch zoom, double-click/tap zoom,
       Shift/right-drag + pinch pan, keyboard, focus/fly flights, auto-rotation
       (speed tapers with zoom), reduced-motion rules, IntersectionObserver /
       visibility pausing, and a Canvas-2D vector globe fallback.

   Public API (window.AtlasMap):
     init(stage, {onHover,onCountryClick,onCamera,onReady,onLayers,fitInsets,
                  clouds, doubleClickZoom, debug}) -> api
     _instance, version: "3.0.0-globe", getState(), getStoryScreenPoint(id)
   api: getStoryScreenPoint(id), focusRegion(id, duration?, opts?),
        flyToRegion(id, {zoom=3.8, duration=1700, pan, hold=3000}?),
        resetView(), zoomIn(), zoomOut(), setActiveRegion(id),
        setAutoRotate(bool), setLayers({routes,labels,borders}),
        setClouds(0..1|bool), stopMotion(), getState(), getRenderCount(),
        getDataSummary(), getPerf(), destroy()

   opts.zoom = absolute target zoom (getState().zoom, 0.7..5.0);
   opts.pan  = {lon,lat} absolute centre OR {x,y} CSS-px offset where the pin
               should land from stage centre; opts.hold = post-flight pause ms.
   Pointer taps on countries are delayed 300ms so double-click/tap zoom can
   never fire a stray onCountryClick (pins and keyboard Enter stay immediate;
   pass doubleClickZoom:false to init for immediate clicks + no dblclick zoom).

   Integration contract (short):
     [data-map-stage] square, overflow visible; [data-map-canvas] 100%×100%;
     optional [data-map-overlay] 100%×100% pointer-events:none;
     [data-pin-layer] with [data-globe-pin="regionId"] buttons positioned
     absolute at left:0; top:0. The engine writes ONLY inline
     transform: translate3d(xpx,ypx,0) on pins (plus state classes/attrs
     is-visible / is-hovered / is-active / is-selected / data-side). Centre
     the dot via .globe-pin__dot or CSS translate, never via transform.
     Style [data-globe-pin] hidden by default and reveal .is-visible.
     Pins are not usable until the engine adds is-visible. is-visible now
     also requires the pin to be inside the stage (deep zoom hides off-stage
     pins; getStoryScreenPoint().visible matches the same rule).
   ========================================================================== */

(function () {
  "use strict";

  var DEG = Math.PI / 180;
  var TAU = Math.PI * 2;
  var INIT_LON = 20;
  var INIT_LAT = 12;
  var INIT_ZOOM = 1;
  var ZOOM_MIN = 0.7;
  var ZOOM_MAX_DESKTOP = 5.0;
  var ZOOM_MAX_COMPACT = 4.2;
  var ZOOM_STEP = 1.3;
  var FLY_ZOOM = 3.8;
  var FLY_DURATION = 1700;
  var FLY_HOLD = 3000;
  var DOUBLE_TAP_FACTOR = 2.1;
  var DOUBLE_TAP_WINDOW = 300;   // ms between two taps to count as double
  var TAP_CLICK_DELAY = 300;     // ms click disambiguation while double-click zoom is on
  var DOUBLE_HOLD = 900;
  var DAY_W = 4096;
  var DAY_H = 2048;
  var CLOUD_W = 2048;
  var CLOUD_H = 1024;
  var DEFAULT_CLOUD_LEVEL = 0.72;
  var AUTO_SPEED = 2.4;          // degrees per second at zoom 1 — gentle
  var LAT_LIMIT = 74;
  var PIN_MIN_Z = 0.08;          // pins fade out just before the limb
  var COOLDOWN = 1500;           // ms pause after a user interaction
  var FOCUS_HOLD = 1500;         // ms after a focus flight before auto resumes
  var RESET_HOLD = 750;
  var ZOOM_HOLD = 550;
  var DRAG_LON = 0.27;           // degrees per css pixel at zoom 1
  var DRAG_LAT = 0.24;
  var INERTIA_DECAY = 0.90;      // per 16.67 ms
  var INERTIA_MIN = 0.004;       // deg / ms
  var INERTIA_MAX = 0.24;
  var OVERLAY_W = 2048;
  var OVERLAY_H = 1024;
  var MASK_W = 1024;
  var MASK_H = 512;
  var FOCUS_ZOOM = { burundi: 1.3, india: 1.22, dubai: 1.3, london: 1.26, ethiopia: 1.24 };
  var STORY_ACCENTS = {};

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function normLon(lon) { return ((((lon + 180) % 360) + 360) % 360) - 180; }
  function shortestDelta(from, to) { return normLon(to - from); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function hexToRgb(hex) {
    var v = String(hex || "#F08F69").replace("#", "");
    if (v.length === 3) v = v.charAt(0) + v.charAt(0) + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2);
    var n = parseInt(v, 16);
    if (isNaN(n)) n = 0xF08F69;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgbaColor(hex, alpha) {
    var c = hexToRgb(hex);
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + alpha + ")";
  }
  function rgb01(hex) {
    var c = hexToRgb(hex);
    return [c.r / 255, c.g / 255, c.b / 255];
  }

  function prefersReducedNow() {
    var cls = !!(document.documentElement && document.documentElement.classList.contains("reduce-motion"));
    var media = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return cls || media;
  }

  /* ---- Natural Earth decoding helpers (same portolano format as before) -- */

  function decodeRing(encoded, precision) {
    var scale = Math.pow(10, precision);
    var points = [];
    var index = 0;
    var lon = 0;
    var lat = 0;
    while (index < encoded.length) {
      var shift = 0;
      var bits = 0;
      var byte;
      do {
        byte = encoded.charCodeAt(index++) - 63;
        bits |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20 && index < encoded.length);
      lon += bits & 1 ? ~(bits >> 1) : bits >> 1;
      shift = 0;
      bits = 0;
      do {
        byte = encoded.charCodeAt(index++) - 63;
        bits |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20 && index < encoded.length);
      lat += bits & 1 ? ~(bits >> 1) : bits >> 1;
      points.push([lon / scale, lat / scale]);
    }
    return points;
  }

  function decodePortolano(doc) {
    if (!doc || !doc.geometry || !doc.encoding) return [];
    var precision = doc.encoding.precision;
    if (doc.kind === "polygons") {
      return doc.geometry
        .map(function (shape) {
          return shape.map(function (ring) { return decodeRing(ring, precision); });
        })
        .filter(function (shape) { return shape.length && shape[0].length > 2; });
    }
    return doc.geometry
      .map(function (ring) { return decodeRing(ring, precision); })
      .filter(function (ring) { return ring.length > 1; });
  }

  function normalizeGeoJsonGeometry(geometry) {
    if (!geometry || !geometry.coordinates) return [];
    if (geometry.type === "Polygon") return [geometry.coordinates];
    if (geometry.type === "MultiPolygon") return geometry.coordinates;
    return [];
  }

  function polygonsBBox(polygons) {
    var minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
    for (var p = 0; p < polygons.length; p += 1) {
      var polygon = polygons[p];
      for (var r = 0; r < polygon.length; r += 1) {
        var ring = polygon[r];
        for (var i = 0; i < ring.length; i += 1) {
          var pt = ring[i];
          if (pt[0] < minLon) minLon = pt[0];
          if (pt[0] > maxLon) maxLon = pt[0];
          if (pt[1] < minLat) minLat = pt[1];
          if (pt[1] > maxLat) maxLat = pt[1];
        }
      }
    }
    return { west: minLon, south: minLat, east: maxLon, north: maxLat };
  }

  function ringBBox(ring) {
    var minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
    for (var i = 0; i < ring.length; i += 1) {
      var pt = ring[i];
      if (pt[0] < minLon) minLon = pt[0];
      if (pt[0] > maxLon) maxLon = pt[0];
      if (pt[1] < minLat) minLat = pt[1];
      if (pt[1] > maxLat) maxLat = pt[1];
    }
    return { west: minLon, south: minLat, east: maxLon, north: maxLat };
  }

  function pointInRing(ring, x, y) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1];
      var xj = ring[j][0], yj = ring[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function makeUnit(lon, lat) {
    var phi = lat * DEG;
    var lam = lon * DEG;
    var cp = Math.cos(phi);
    return { x: cp * Math.cos(lam), y: cp * Math.sin(lam), z: Math.sin(phi) };
  }

  function buildRouteArc(a, b) {
    var dot = clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1);
    var omega = Math.acos(dot);
    var steps = Math.max(10, Math.ceil(omega / (3.5 * DEG)));
    var sinO = Math.sin(omega);
    var out = [];
    for (var i = 0; i <= steps; i += 1) {
      var t = i / steps;
      var w1, w2;
      if (sinO < 0.0001) { w1 = 1 - t; w2 = t; }
      else { w1 = Math.sin((1 - t) * omega) / sinO; w2 = Math.sin(t * omega) / sinO; }
      var ux = a.x * w1 + b.x * w2;
      var uy = a.y * w1 + b.y * w2;
      var uz = a.z * w1 + b.z * w2;
      var len = Math.hypot(ux, uy, uz) || 1;
      ux /= len; uy /= len; uz /= len;
      out.push({
        lon: Math.atan2(uy, ux) / DEG,
        lat: Math.asin(clamp(uz, -1, 1)) / DEG,
        lift: 0.055 * Math.sin(Math.PI * t)
      });
    }
    return out;
  }

  /* ====================================================================== */

  function initMap(stage, options) {
    if (!stage) throw new Error("AtlasMap: map stage is missing.");
    var opts = options || {};
    var data = window.WORLD_ATLAS_DATA || null;
    if (!data) throw new Error("World data has not loaded. Check assets/data/world-data.js.");
    var atlas = window.ATLAS || {};
    var regions = atlas.regions || {};
    var regionOrder = (atlas.regionOrder || []).filter(function (id) { return !!regions[id]; });

    var canvas = stage.querySelector("[data-map-canvas]");
    if (!canvas) throw new Error("AtlasMap: [data-map-canvas] canvas is missing.");

    var docEl = document.documentElement;

    /* ---- geometry data ---------------------------------------------------- */

    var landShapes = decodePortolano(data.land);
    var landRings = [];
    landShapes.forEach(function (shape) {
      shape.forEach(function (ring) { landRings.push(ring); });
    });

    var story = [];
    var storyByIso = {};
    var storyByRegion = {};
    if (data.storyCountries && data.storyCountries.features) {
      data.storyCountries.features.forEach(function (feature) {
        var props = feature.properties || {};
        var iso = props.ISO_A3 || props.iso || "";
        var regionId = null;
        for (var i = 0; i < regionOrder.length; i += 1) {
          if (regions[regionOrder[i]] && regions[regionOrder[i]].iso === iso) { regionId = regionOrder[i]; break; }
        }
        if (!regionId) return;
        var polygons = normalizeGeoJsonGeometry(feature.geometry).filter(function (poly) {
          return poly && poly.length && poly[0] && poly[0].length > 2;
        });
        if (!polygons.length) return;
        var region = regions[regionId];
        var accent = region.mapAccent || region.accent || "#F08F69";
        STORY_ACCENTS[regionId] = accent;
        var item = {
          regionId: regionId,
          iso: iso,
          name: props.NAME || region.country || regionId,
          polygons: polygons,
          bbox: polygonsBBox(polygons),
          accent: accent
        };
        story.push(item);
        storyByIso[iso] = item;
        storyByRegion[regionId] = item;
      });
    }

    var hitShapes = story.map(function (item) {
      return {
        regionId: item.regionId,
        polygons: item.polygons.map(function (polygon) {
          return { rings: polygon, bbox: ringBBox(polygon[0]) };
        })
      };
    });

    var passiveCountries = [];
    var passiveRings = [];
    if (data.countries && data.countries.features) {
      data.countries.features.forEach(function (feature) {
        var props = feature.properties || {};
        var iso = props.ISO_A3 || props.iso || "";
        if (iso && storyByIso[iso]) return;
        var polygons = normalizeGeoJsonGeometry(feature.geometry);
        if (!polygons.length) return;
        var item = {
          iso: iso,
          name: props.NAME || props.name || "",
          polygons: polygons,
          bbox: polygonsBBox(polygons)
        };
        passiveCountries.push(item);
        polygons.forEach(function (polygon) {
          polygon.forEach(function (ring) { if (ring.length > 1) passiveRings.push(ring); });
        });
      });
    }

    var labelsData = data.labels || {};
    var oceanLabels = (labelsData.oceans || []).slice();
    var regionLabels = (labelsData.regions || []).slice();
    var storyNames = {};
    story.forEach(function (item) { storyNames[String(item.name).toLowerCase()] = true; });
    var labelTotal = 0;
    var countryLabels = (labelsData.countries || []).filter(function (label) {
      if (!label || !isFinite(label.lon) || !isFinite(label.lat)) return false;
      if (label.regionId && storyByRegion[label.regionId]) return false;
      if (storyNames[String(label.name || "").toLowerCase()]) return false;
      return true;
    });
    if (!oceanLabels.length) {
      oceanLabels = [
        { name: "Atlantic Ocean", lon: -34, lat: 22 },
        { name: "Indian Ocean", lon: 76, lat: -16 },
        { name: "Pacific Ocean", lon: -142, lat: 8 },
        { name: "Southern Ocean", lon: 24, lat: -58 },
        { name: "Arctic Ocean", lon: 10, lat: 79 }
      ];
    }

    labelTotal = oceanLabels.length + regionLabels.length + (labelsData.countries || []).length;

    // Story pins & pre-baked great-circle route threads.
    var pinUnits = {};
    var routeArcs = [];
    for (var ri = 0; ri < regionOrder.length; ri += 1) {
      var rid = regionOrder[ri];
      var pin = regions[rid] && regions[rid].pin;
      if (pin && isFinite(pin.lon) && isFinite(pin.lat)) pinUnits[rid] = makeUnit(pin.lon, pin.lat);
    }
    for (var ai = 0; ai < regionOrder.length - 1; ai += 1) {
      var aId = regionOrder[ai];
      var bId = regionOrder[ai + 1];
      if (pinUnits[aId] && pinUnits[bId]) routeArcs.push({ a: aId, b: bId, points: buildRouteArc(pinUnits[aId], pinUnits[bId]) });
    }


    /* ---- overlay canvas + pin layer --------------------------------------- */

    var overlayCanvas = stage.querySelector("[data-map-overlay]");
    var createdOverlay = false;
    if (!overlayCanvas) {
      overlayCanvas = document.createElement("canvas");
      overlayCanvas.setAttribute("data-map-overlay", "");
      overlayCanvas.setAttribute("aria-hidden", "true");
      overlayCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";
      if (canvas.parentNode) canvas.parentNode.insertBefore(overlayCanvas, canvas.nextSibling);
      else stage.appendChild(overlayCanvas);
      createdOverlay = true;
    } else if (!overlayCanvas.hasAttribute("aria-hidden")) {
      overlayCanvas.setAttribute("aria-hidden", "true");
    }
    var octx = null;
    try { octx = overlayCanvas.getContext("2d"); } catch (e) { octx = null; }

    var pinLayer = stage.querySelector("[data-pin-layer]");
    var createdPinLayer = false;
    if (!pinLayer) {
      pinLayer = document.createElement("div");
      pinLayer.setAttribute("data-pin-layer", "");
      pinLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;";
      stage.appendChild(pinLayer);
      createdPinLayer = true;
    }
    var pinButtons = {};
    var pinCache = {};
    var pinNodes = pinLayer.querySelectorAll("[data-globe-pin]");
    for (var pi = 0; pi < pinNodes.length; pi += 1) {
      var pId = pinNodes[pi].getAttribute("data-globe-pin");
      if (pId && regions[pId] && !pinButtons[pId]) {
        pinButtons[pId] = pinNodes[pi];
        pinNodes[pi].classList.add("globe-pin");
      }
    }
    for (var rj = 0; rj < regionOrder.length; rj += 1) {
      var rId = regionOrder[rj];
      if (pinButtons[rId]) continue;
      var regionDef = regions[rId] || {};
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "globe-pin";
      btn.setAttribute("data-globe-pin", rId);
      btn.setAttribute("aria-label", "Explore " + (regionDef.label || rId));
      btn.style.setProperty("--pin", regionDef.mapAccent || regionDef.accent || "#F08F69");
      var dot = document.createElement("span");
      dot.className = "globe-pin__dot";
      dot.textContent = regionDef.number || "";
      var lab = document.createElement("span");
      lab.className = "globe-pin__label";
      lab.textContent = regionDef.mapLabel || regionDef.label || rId;
      btn.appendChild(dot);
      btn.appendChild(lab);
      pinLayer.appendChild(btn);
      pinButtons[rId] = btn;
    }
    for (var pk in pinButtons) {
      if (!Object.prototype.hasOwnProperty.call(pinButtons, pk)) continue;
      var pb = pinButtons[pk];
      pb.classList.remove("is-visible", "is-hovered", "is-active", "is-selected");
      pb.setAttribute("aria-hidden", "true");
      pb.tabIndex = -1;
      pinCache[pk] = { x: -9999, y: -9999, z: -9, visible: false, side: null };
    }

    /* ---- view / state ------------------------------------------------------ */

    var view = { lon: INIT_LON, lat: INIT_LAT, zoom: INIT_ZOOM };
    var autoRotateEnabled = true;
    var autoDisabledWhileReduced = false;
    var activeId = null;
    var hoverId = null;
    var dragging = false;
    var pointerInside = false;
    var pinFocused = false;
    var interacted = false;
    var flight = null;
    var inertia = null;
    var holdUntil = 0;
    var dirty = true;
    var ready = false;
    var destroyed = false;
    var rafId = 0;
    var lastTs = 0;
    var renderCount = 0;
    var mode = "webgl";
    var fallbackReason = null;
    var layerVisibility = { routes: true, labels: true, borders: true };
    var glState = null;
    var fctx = null;
    var lastGlError = null;
    var textureSource = "procedural";
    var textureMeta = (window.EARTH_TEXTURES && window.EARTH_TEXTURES.meta) || null;
    var cloudMeta = (window.EARTH_TEXTURES && window.EARTH_TEXTURES.cloudMeta) || null;
    var cloudLevel = (typeof opts.clouds === "number" && isFinite(opts.clouds)) ? clamp(opts.clouds, 0, 1) : (opts.clouds === false ? 0 : DEFAULT_CLOUD_LEVEL);
    var cloudAvailable = false;
    var cloudSource = "none";
    var baseImagePending = false;
    var imageGeneration = 0;
    var resizeObserver = null;
    var intersectionObserver = null;
    var mutationObserver = null;
    var inView = true;
    var docVisible = !document.hidden;
    var perf = { lastRenderMs: 0, avgRenderMs: 0, maxRenderMs: 0, samples: 0 };
    var listeners = [];
    var pinListeners = [];
    var motionOverride = null;
    var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var reduced = false;

    function computeReduced() {
      var cls = !!(docEl && docEl.classList.contains("reduce-motion"));
      if (motionOverride !== null) return cls || motionOverride;
      return cls || !!(motionQuery && motionQuery.matches);
    }
    reduced = computeReduced();

    /* ---- sizing ------------------------------------------------------------ */

    var cssW = 1, cssH = 1, dpr = 1, cx = 0.5, cy = 0.5, baseR = 1, zoomMax = ZOOM_MAX_DESKTOP;

    function currentRadius() { return baseR * view.zoom; }

    function measure() {
      var rect = stage.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cx = cssW / 2;
      cy = cssH / 2;
      var minDim = Math.min(cssW, cssH);
      baseR = minDim * (minDim < 420 ? 0.365 : 0.34);
      zoomMax = minDim < 480 ? ZOOM_MAX_COMPACT : ZOOM_MAX_DESKTOP;
      view.zoom = clamp(view.zoom, ZOOM_MIN, zoomMax);
      var pw = Math.max(1, Math.round(cssW * dpr));
      var ph = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      if (overlayCanvas && (overlayCanvas.width !== pw || overlayCanvas.height !== ph)) {
        overlayCanvas.width = pw;
        overlayCanvas.height = ph;
      }
      if (glState && glState.gl) glState.gl.viewport(0, 0, pw, ph);
    }

    /* ---- colour / map helpers ---------------------------------------------- */

    function accentOf(id) {
      var r = regions[id];
      return (r && (r.mapAccent || r.accent)) || "#F08F69";
    }

    /* ---- canvas baking: equirectangular overlay, story masks, procedural --- */

    function makeMapProjection(w, h) {
      return {
        fx: function (lon) { return ((lon + 180) / 360) * w; },
        fy: function (lat) { return ((90 - lat) / 180) * h; }
      };
    }

    function tracePolygons(g, polygons, fx, fy) {
      for (var p = 0; p < polygons.length; p += 1) {
        var polygon = polygons[p];
        for (var r = 0; r < polygon.length; r += 1) {
          var ring = polygon[r];
          if (!ring.length) continue;
          g.moveTo(fx(ring[0][0]), fy(ring[0][1]));
          for (var i = 1; i < ring.length; i += 1) g.lineTo(fx(ring[i][0]), fy(ring[i][1]));
          g.closePath();
        }
      }
    }

    function traceLandShapes(g, fx, fy) {
      for (var s = 0; s < landShapes.length; s += 1) {
        var rings = landShapes[s];
        for (var r = 0; r < rings.length; r += 1) {
          var ring = rings[r];
          if (!ring.length) continue;
          g.moveTo(fx(ring[0][0]), fy(ring[0][1]));
          for (var i = 1; i < ring.length; i += 1) g.lineTo(fx(ring[i][0]), fy(ring[i][1]));
          g.closePath();
        }
      }
    }

    function bakeOverlayCanvas() {
      var W = OVERLAY_W, H = OVERLAY_H;
      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var g = cv.getContext("2d");
      if (!g) return null;
      var pr = makeMapProjection(W, H);
      var fx = pr.fx, fy = pr.fy;
      var k = W / 2048;

      g.clearRect(0, 0, W, H);
      g.lineJoin = "round";
      g.lineCap = "round";

      // Graticule — very quiet so the Blue Marble stays the star.
      g.beginPath();
      for (var lon = -180; lon <= 180; lon += 20) {
        if (lon === 0 || lon === -180 || lon === 180) continue;
        g.moveTo(fx(lon), fy(-82));
        g.lineTo(fx(lon), fy(82));
      }
      for (var lat = -60; lat <= 60; lat += 20) {
        if (lat === 0) continue;
        g.moveTo(fx(-180), fy(lat));
        g.lineTo(fx(180), fy(lat));
      }
      g.strokeStyle = "rgba(166,198,240,0.085)";
      g.lineWidth = 1.15 * k;
      g.stroke();

      g.beginPath();
      g.moveTo(fx(-180), fy(0)); g.lineTo(fx(180), fy(0));
      g.moveTo(fx(0), fy(-82)); g.lineTo(fx(0), fy(82));
      g.strokeStyle = "rgba(186,212,246,0.14)";
      g.lineWidth = 1.25 * k;
      g.stroke();

      // Coastlines, in a faint warm ink.
      g.beginPath();
      traceLandShapes(g, fx, fy);
      g.strokeStyle = "rgba(255,232,192,0.26)";
      g.lineWidth = 1.5 * k;
      g.stroke();

      // Passive country borders.
      g.beginPath();
      for (var pc = 0; pc < passiveCountries.length; pc += 1) tracePolygons(g, passiveCountries[pc].polygons, fx, fy);
      g.strokeStyle = "rgba(186,214,250,0.40)";
      g.lineWidth = 1.25 * k;
      g.stroke();

      // Story fills — accent tint + soft halo.
      for (var si = 0; si < story.length; si += 1) {
        var st = story[si];
        g.save();
        g.beginPath();
        tracePolygons(g, st.polygons, fx, fy);
        g.shadowColor = rgbaColor(st.accent, 0.9);
        g.shadowBlur = 25 * k;
        g.fillStyle = rgbaColor(st.accent, 0.40);
        g.fill("evenodd");
        g.restore();
      }

      // Story borders — warm glow + crisp cream line.
      g.save();
      g.beginPath();
      for (var sb = 0; sb < story.length; sb += 1) tracePolygons(g, story[sb].polygons, fx, fy);
      g.shadowColor = "rgba(255,214,160,0.9)";
      g.shadowBlur = 12 * k;
      g.strokeStyle = "rgba(255,214,164,0.42)";
      g.lineWidth = 6 * k;
      g.stroke();
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(255,244,224,0.96)";
      g.lineWidth = 2.45 * k;
      g.stroke();
      g.restore();

      return cv;
    }

    function bakeMaskCanvases() {
      var W = MASK_W, H = MASK_H;
      var pr = makeMapProjection(W, H);
      var groups = [
        { ids: ["burundi", "india", "dubai"] },
        { ids: ["london", "ethiopia"] }
      ];
      var chans = ["#ff0000", "#00ff00", "#0000ff"];
      return groups.map(function (grp) {
        var cv = document.createElement("canvas");
        cv.width = W; cv.height = H;
        var g = cv.getContext("2d");
        g.fillStyle = "#000000";
        g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = "lighter";
        for (var i = 0; i < grp.ids.length; i += 1) {
          var st = storyByRegion[grp.ids[i]];
          if (!st) continue;
          g.beginPath();
          tracePolygons(g, st.polygons, pr.fx, pr.fy);
          g.fillStyle = chans[i];
          g.fill("evenodd");
        }
        return cv;
      });
    }

    function bakeProceduralDay() {
      var W = 1024, H = 512;
      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var g = cv.getContext("2d");
      var grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, "#102b3f");
      grd.addColorStop(0.45, "#0c3049");
      grd.addColorStop(0.75, "#0a2a44");
      grd.addColorStop(1, "#071b2f");
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
      g.beginPath();
      traceLandShapes(g, function (lon) { return ((lon + 180) / 360) * W; }, function (lat) { return ((90 - lat) / 180) * H; });
      g.fillStyle = "#35564f";
      g.fill("evenodd");
      g.strokeStyle = "rgba(244,220,178,0.5)";
      g.lineWidth = 1.2;
      g.stroke();
      return cv;
    }


    /* ---- WebGL: full-screen triangle + analytic sphere shader --------------- */

    var VERT_SRC = "attribute vec2 aPos;\nvoid main() { gl_Position = vec4(aPos, 0.0, 1.0); }";

    var FRAG_SRC = [
      "precision highp float;",
      "",
      "uniform vec2 uCenter;",
      "uniform float uRadius;",
      "uniform float uLon0;",
      "uniform float uLat0;",
      "uniform float uTime;",
      "uniform vec3 uRimTint;",
      "uniform vec3 uActiveColor;",
      "uniform vec3 uHoverColor;",
      "uniform vec3 uActiveA;",
      "uniform vec3 uActiveB;",
      "uniform vec3 uHoverA;",
      "uniform vec3 uHoverB;",
      "uniform float uOverlayOpacity;",
      "uniform float uCloudAmount;",
      "uniform sampler2D uClouds;",
      "uniform sampler2D uDay;",
      "uniform sampler2D uOverlay;",
      "uniform sampler2D uMaskA;",
      "uniform sampler2D uMaskB;",
      "",
      "#ifdef USE_GRAD",
      "vec4 globeSample(sampler2D tex, vec2 uv) {",
      "  vec2 dx = dFdx(uv);",
      "  vec2 dy = dFdy(uv);",
      "  dx.x -= floor(dx.x + 0.5);",
      "  dy.x -= floor(dy.x + 0.5);",
      "  return texture2DGradEXT(tex, uv, dx, dy);",
      "}",
      "#else",
      "vec4 globeSample(sampler2D tex, vec2 uv) {",
      "  return texture2D(tex, uv);",
      "}",
      "#endif",
      "",
      "float hash12(vec2 p) {",
      "  vec3 p3 = fract(vec3(p.xyx) * 0.1031);",
      "  p3 += dot(p3, p3.yzx + 33.33);",
      "  return fract((p3.x + p3.y) * p3.z);",
      "}",
      "",
      "void main() {",
      "  const float PI = 3.14159265359;",
      "  const float TAU = 6.28318530718;",
      "  vec2 p = (gl_FragCoord.xy - uCenter) / uRadius;",
      "  float rr = length(p);",
      "  float px = 1.0 / uRadius;",
      "  vec2 dir = rr > 0.0001 ? p / rr : vec2(0.0);",
      "  float side = 0.52 + 0.48 * smoothstep(-0.9, 0.85, dot(dir, normalize(vec2(-0.48, 0.58))));",
      "",
      "  // Outer atmosphere: wide cool halo plus a tight warm limb glow.",
      "  float dOut = max(rr - 1.0, 0.0);",
      "  float halo = exp(-dOut * 6.8) * 0.33 + exp(-dOut * 26.0) * 0.48;",
      "  float breath = 1.0 + 0.055 * sin(uTime * 0.7);",
      "  float aOut = clamp(halo * side * breath, 0.0, 1.0);",
      "  vec3 rimMix = mix(vec3(0.27, 0.49, 1.0), uRimTint, clamp(exp(-dOut * 25.0), 0.0, 1.0));",
      "  vec3 outsideCol = rimMix * (0.80 + 0.68 * exp(-dOut * 22.0));",
      "  float sunSide = smoothstep(-0.15, 0.95, dot(dir, normalize(vec2(-0.48, 0.58))));",
      "  outsideCol += uRimTint * sunSide * exp(-dOut * 18.0) * 0.24;",
      "  vec4 outside = vec4(outsideCol * aOut * 1.30, aOut);",
      "",
      "  // Inside the sphere (orthographic ray-sphere).",
      "  float z = sqrt(max(1.0 - min(rr * rr, 1.0), 0.0));",
      "  float sinLat0 = sin(uLat0);",
      "  float cosLat0 = cos(uLat0);",
      "  float lat = asin(clamp(z * sinLat0 + p.y * cosLat0, -1.0, 1.0));",
      "  float lon = uLon0 + atan(p.x, z * cosLat0 - p.y * sinLat0);",
      "  vec2 uv = vec2(lon / TAU + 0.5, 0.5 - lat / PI);",
      "",
      "  vec3 day = globeSample(uDay, uv).rgb;",
      "  vec4 ov = globeSample(uOverlay, uv);",
      "",
      "  vec3 n = vec3(p.x, p.y, z);",
      "  vec3 L = normalize(vec3(-0.36, 0.38, 0.85));",
      "  float ndl = dot(n, L);",
      "  float diff = smoothstep(-0.32, 0.92, ndl);",
      "  float wrap = 0.17 + 0.83 * diff;",
      "",
      "  // Blue Marble grade: richer contrast, cooler/deeper ocean, warm land.",
      "  vec3 col = day;",
      "  float lum = dot(col, vec3(0.299, 0.587, 0.114));",
      "  col = mix(vec3(lum), col, 1.10);",
      "  col = pow(max(col, vec3(0.0)), vec3(1.10));",
      "  float water = smoothstep(0.035, 0.20, day.b - day.r) * smoothstep(-0.01, 0.11, day.b - day.g);",
      "  col = mix(col, col * vec3(0.74, 0.92, 1.18), water * 0.55);",
      "",
      "  vec3 lit = col * wrap * 1.22;",
      "  lit += vec3(0.02, 0.035, 0.065) * (1.0 - wrap);",
      "  lit *= mix(vec3(0.93, 0.99, 1.10), vec3(1.07, 1.01, 0.92), diff);",
      "",
      "  // Ocean specular plus a broad sheen.",
      "  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));",
      "  float nh = max(dot(n, H), 0.0);",
      "  float spec = pow(nh, 46.0) * 1.15 + pow(nh, 8.0) * 0.13;",
      "  float shimmer = 1.0 + 0.05 * sin(uTime * 0.9 + p.x * 5.0 + p.y * 3.0);",
      "  lit += vec3(1.0, 0.86, 0.64) * water * spec * diff * shimmer;",
      "",
      "  // Animated cloud veil: two drifting layers of the procedural cloud map.",
      "  vec2 cuvA = uv + vec2(uTime * 0.0018, 0.0);",
      "  vec2 cuvB = uv * vec2(1.0, 1.07) + vec2(uTime * 0.0030 + 0.37, 0.02);",
      "  float clA = globeSample(uClouds, cuvA).r;",
      "  float clB = globeSample(uClouds, cuvB).r;",
      "  float cloud = clamp(clA * 0.82 + clB * 0.52 - 0.16, 0.0, 1.0);",
      "  cloud = smoothstep(0.10, 0.78, cloud);",
      "  cloud *= uCloudAmount * (0.72 + 0.28 * smoothstep(0.0, 0.85, diff));",
      "  lit *= 1.0 - 0.13 * smoothstep(0.22, 0.85, clA) * uCloudAmount * diff;",
      "  vec3 cloudCol = vec3(0.95, 0.97, 1.0) * (0.34 + 0.82 * diff);",
      "  lit = mix(lit, cloudCol, cloud * 0.58);",
      "",
      "  // Baked overlay: borders, graticule, coastlines, story fills.",
      "  float ovA = ov.a * uOverlayOpacity;",
      "  vec3 ovc = ov.rgb * (0.50 + 0.64 * diff) + ov.rgb * 0.08;",
      "  lit = mix(lit, ovc, ovA);",
      "",
      "  // Story masks: active + hover accent glow.",
      "  vec3 mA = texture2D(uMaskA, uv).rgb;",
      "  vec3 mB = texture2D(uMaskB, uv).rgb;",
      "  float act = clamp(dot(mA, uActiveA) + dot(mB, uActiveB), 0.0, 1.0);",
      "  float hov = clamp(dot(mA, uHoverA) + dot(mB, uHoverB), 0.0, 1.0);",
      "  float hiLit = 0.55 + 0.65 * smoothstep(-0.25, 0.60, ndl);",
      "  lit += uActiveColor * act * 0.34 * hiLit;",
      "  lit += uHoverColor * hov * 0.24 * hiLit;",
      "",
      "  // Atmosphere on the disc: warm limb + blue fresnel.",
      "  float fres = 1.0 - z;",
      "  float rim = pow(clamp(fres, 0.0, 1.0), 3.1);",
      "  lit = mix(lit, uRimTint, rim * (0.29 + 0.49 * side));",
      "  lit += vec3(0.24, 0.46, 1.0) * pow(clamp(fres, 0.0, 1.0), 5.5) * 0.35;",
      "",
      "  lit = lit / (1.0 + lit * 0.10);",
      "  lit += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;",
      "",
      "  // Anti-aliased limb over the outer halo.",
      "  float inAlpha = 1.0 - smoothstep(1.0 - px * 1.25, 1.0 + px * 1.25, rr);",
      "  vec4 inside = vec4(lit, 1.0);",
      "  gl_FragColor = mix(outside, inside, inAlpha);",
      "}"
    ].join("\n");

    function compileShader(gl, type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        var info = gl.getShaderInfoLog(sh) || "unknown shader compile error";
        gl.deleteShader(sh);
        throw new Error(info);
      }
      return sh;
    }

    function setupWebGL() {
      var attrs = {
        alpha: true,
        antialias: true,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance"
      };
      var gl = null;
      try { gl = canvas.getContext("webgl", attrs) || canvas.getContext("experimental-webgl", attrs); } catch (e) { gl = null; }
      if (!gl) { fallbackReason = "no-webgl"; return null; }

      var useGrad = false;
      try {
        useGrad = !!(gl.getExtension("OES_standard_derivatives") && gl.getExtension("EXT_shader_texture_lod"));
      } catch (e) { useGrad = false; }

      var program = null;
      try {
        var prefix = useGrad
          ? "#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n#define USE_GRAD 1\n"
          : "";
        var vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        var fs = compileShader(gl, gl.FRAGMENT_SHADER, prefix + FRAG_SRC);
        program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program) || "program link failed");
        }
      } catch (err) {
        lastGlError = "shader: " + (err && err.message ? err.message : String(err));
        fallbackReason = "shader-compile";
        try { gl.getExtension("WEBGL_lose_context") && gl.getExtension("WEBGL_lose_context").loseContext(); } catch (e2) {}
        return null;
      }

      var vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var aPos = gl.getAttribLocation(program, "aPos");

      var names = ["uCenter", "uRadius", "uLon0", "uLat0", "uTime", "uRimTint", "uActiveColor", "uHoverColor", "uActiveA", "uActiveB", "uHoverA", "uHoverB", "uOverlayOpacity", "uCloudAmount", "uDay", "uClouds", "uOverlay", "uMaskA", "uMaskB"];
      var uniforms = {};
      for (var ni = 0; ni < names.length; ni += 1) uniforms[names[ni]] = gl.getUniformLocation(program, names[ni]);

      function blankTex() {
        var t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([4, 12, 24, 255]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      }

      var anisoExt = gl.getExtension("EXT_texture_filter_anisotropic") || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic") || gl.getExtension("MOZ_EXT_texture_filter_anisotropic");
      var maxAniso = 1;
      if (anisoExt) {
        try { maxAniso = Math.min(4, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1); } catch (e) { maxAniso = 1; }
      }

      var dbg = gl.getExtension("WEBGL_debug_renderer_info");
      var renderer = "";
      try { renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)); } catch (e) { renderer = "webgl"; }

      glState = {
        gl: gl,
        program: program,
        vbo: vbo,
        aPos: aPos,
        uniforms: uniforms,
        dayTex: blankTex(),
        cloudTex: blankTex(),
        overlayTex: blankTex(),
        maskATex: blankTex(),
        maskBTex: blankTex(),
        anisoExt: anisoExt,
        maxAniso: maxAniso,
        renderer: renderer
      };
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      return glState;
    }

    function uploadDayTexture(source) {
      var gl = glState.gl;
      var W = DAY_W, H = DAY_H;
      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var g = cv.getContext("2d");
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.fillStyle = "#07182b";
      g.fillRect(0, 0, W, H);
      g.drawImage(source, 0, 0, W, H);
      gl.bindTexture(gl.TEXTURE_2D, glState.dayTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (glState.anisoExt) gl.texParameterf(gl.TEXTURE_2D, glState.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, glState.maxAniso);
    }

    function uploadCloudTexture(source) {
      var gl = glState.gl;
      var W = CLOUD_W, H = CLOUD_H;
      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var g = cv.getContext("2d");
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.fillStyle = "#000000";
      g.fillRect(0, 0, W, H);
      g.drawImage(source, 0, 0, W, H);
      gl.bindTexture(gl.TEXTURE_2D, glState.cloudTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (glState.anisoExt) gl.texParameterf(gl.TEXTURE_2D, glState.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(2, glState.maxAniso));
    }

    function uploadOverlayTexture(cv) {
      var gl = glState.gl;
      gl.bindTexture(gl.TEXTURE_2D, glState.overlayTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (glState.anisoExt) gl.texParameterf(gl.TEXTURE_2D, glState.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(2, glState.maxAniso));
    }

    function uploadMaskTexture(tex, cv) {
      var gl = glState.gl;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    function bakeAndUploadOverlay() {
      if (!glState) return false;
      try {
        var ovc = bakeOverlayCanvas();
        if (ovc) uploadOverlayTexture(ovc);
        var masks = bakeMaskCanvases();
        if (masks && masks[0]) uploadMaskTexture(glState.maskATex, masks[0]);
        if (masks && masks[1]) uploadMaskTexture(glState.maskBTex, masks[1]);
        return true;
      } catch (err) {
        lastGlError = "overlay: " + (err && err.message ? err.message : String(err));
        return false;
      }
    }

    /* ---- Canvas-2D fallback: vector globe geometry + horizon clipping ------- */

    var vectorGeo = null;

    function buildUnitFlat(ring) {
      var n = ring.length;
      var a = new Float32Array(n * 3);
      for (var i = 0; i < n; i += 1) {
        var phi = ring[i][1] * DEG;
        var lam = ring[i][0] * DEG;
        var cp = Math.cos(phi);
        a[i * 3] = cp * Math.cos(lam);
        a[i * 3 + 1] = cp * Math.sin(lam);
        a[i * 3 + 2] = Math.sin(phi);
      }
      return a;
    }

    function ensureVectorGeo() {
      if (vectorGeo) return vectorGeo;
      var maxPts = 0;
      function note(flat) { if (flat.length / 3 > maxPts) maxPts = flat.length / 3; }
      var land = landShapes.map(function (shape) {
        return shape.map(function (ring) { var f = buildUnitFlat(ring); note(f); return f; });
      });
      var storyGeo = {};
      story.forEach(function (st) {
        storyGeo[st.regionId] = st.polygons.map(function (poly) {
          return poly.map(function (ring) { var f = buildUnitFlat(ring); note(f); return f; });
        });
      });
      var passive = passiveRings.map(function (ring) { var f = buildUnitFlat(ring); note(f); return f; });
      var grat = [];
      function addGrat(lonLat) { var f = buildUnitFlat(lonLat); note(f); grat.push(f); }
      for (var lat = -60; lat <= 60; lat += 20) {
        var line = [];
        for (var lon = -180; lon <= 180; lon += 6) line.push([lon, lat]);
        addGrat(line);
      }
      for (var lon2 = -180; lon2 < 180; lon2 += 20) {
        var mer = [];
        for (var lat2 = -80; lat2 <= 80; lat2 += 6) mer.push([lon2, lat2]);
        addGrat(mer);
      }
      vectorGeo = {
        land: land,
        story: storyGeo,
        passive: passive,
        grat: grat,
        scratchX: new Float32Array(maxPts + 8),
        scratchY: new Float32Array(maxPts + 8),
        scratchZ: new Float32Array(maxPts + 8)
      };
      return vectorGeo;
    }

    function projectRingFlat(flat, c) {
      var vg = vectorGeo;
      var n = (flat.length / 3) | 0;
      var sx = vg.scratchX, sy = vg.scratchY, sz = vg.scratchZ;
      for (var i = 0; i < n; i += 1) {
        var xw = flat[i * 3], yw = flat[i * 3 + 1], zw = flat[i * 3 + 2];
        var xe = xw * c.cl + yw * c.sl;
        var X = yw * c.cl - xw * c.sl;
        var Y = zw * c.cp0 - xe * c.sp0;
        var Z = zw * c.sp0 + xe * c.cp0;
        sx[i] = c.cx + c.R * X;
        sy[i] = c.cy - c.R * Y;
        sz[i] = Z;
      }
      return n;
    }

    function crossingPoint(i, j, c) {
      var vg = vectorGeo;
      var zi = vg.scratchZ[i], zj = vg.scratchZ[j];
      var t = zi / (zi - zj);
      var xi = (vg.scratchX[i] - c.cx) / c.R;
      var yi = (c.cy - vg.scratchY[i]) / c.R;
      var xj = (vg.scratchX[j] - c.cx) / c.R;
      var yj = (c.cy - vg.scratchY[j]) / c.R;
      var xc = xi + (xj - xi) * t;
      var yc = yi + (yj - yi) * t;
      var len = Math.hypot(xc, yc) || 1;
      xc /= len; yc /= len;
      return { x: c.cx + c.R * xc, y: c.cy - c.R * yc };
    }

    // Returns a flat [x,y,x,y,...] polygon clipped to the visible hemisphere;
    // where the ring dips behind the limb, the shorter limb arc closes it.
    function clipFillRing(flat, c) {
      var n = projectRingFlat(flat, c);
      if (n < 3) return null;
      var vg = vectorGeo;
      var xs = [], ys = [], limb = [];
      var anyLimb = false;
      for (var i = 0; i < n; i += 1) {
        var j = i + 1 === n ? 0 : i + 1;
        var zi = vg.scratchZ[i], zj = vg.scratchZ[j];
        if (zi >= 0) { xs.push(vg.scratchX[i]); ys.push(vg.scratchY[i]); limb.push(0); }
        if ((zi >= 0) !== (zj >= 0)) {
          var cp = crossingPoint(i, j, c);
          xs.push(cp.x); ys.push(cp.y); limb.push(1);
          anyLimb = true;
        }
      }
      var m = xs.length;
      if (m < 3) return null;
      if (!anyLimb) {
        var plain = new Array(m * 2);
        for (var k = 0; k < m; k += 1) { plain[k * 2] = xs[k]; plain[k * 2 + 1] = ys[k]; }
        return plain;
      }
      var out = [];
      for (var q = 0; q < m; q += 1) {
        out.push(xs[q], ys[q]);
        var q2 = q + 1 === m ? 0 : q + 1;
        if (limb[q] && limb[q2]) {
          var a1 = Math.atan2(c.cy - ys[q], xs[q] - c.cx);
          var a2 = Math.atan2(c.cy - ys[q2], xs[q2] - c.cx);
          var dd = a2 - a1;
          while (dd > Math.PI) dd -= TAU;
          while (dd < -Math.PI) dd += TAU;
          var steps = Math.max(1, Math.ceil(Math.abs(dd) / (7 * DEG)));
          for (var s = 1; s < steps; s += 1) {
            var ang = a1 + (dd * s) / steps;
            out.push(c.cx + c.R * Math.cos(ang), c.cy - c.R * Math.sin(ang));
          }
        }
      }
      return out;
    }

    function addClippedRings(ctx, rings, c) {
      var any = false;
      for (var i = 0; i < rings.length; i += 1) {
        var pts = clipFillRing(rings[i], c);
        if (!pts) continue;
        ctx.moveTo(pts[0], pts[1]);
        for (var k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
        ctx.closePath();
        any = true;
      }
      return any;
    }

    function strokeFrontRuns(ctx, flat, c) {
      var n = projectRingFlat(flat, c);
      if (n < 2) return;
      var vg = vectorGeo;
      var pen = false;
      for (var i = 0; i < n; i += 1) {
        var j = i + 1 === n ? 0 : i + 1;
        var zi = vg.scratchZ[i], zj = vg.scratchZ[j];
        if (zi >= 0) {
          if (!pen) { ctx.moveTo(vg.scratchX[i], vg.scratchY[i]); pen = true; }
          else ctx.lineTo(vg.scratchX[i], vg.scratchY[i]);
        }
        if ((zi >= 0) !== (zj >= 0)) {
          var cp = crossingPoint(i, j, c);
          if (!pen) { ctx.moveTo(cp.x, cp.y); pen = true; }
          else ctx.lineTo(cp.x, cp.y);
          pen = false;
        }
      }
    }


    /* ---- projection + pin placement ---------------------------------------- */

    function projectGeo(lon, lat) {
      var phi = lat * DEG;
      var lam = (lon - view.lon) * DEG;
      var cp = Math.cos(phi);
      var sp = Math.sin(phi);
      var cl = Math.cos(view.lat * DEG);
      var sl = Math.sin(view.lat * DEG);
      return {
        x: cp * Math.sin(lam),
        y: cl * sp - sl * cp * Math.cos(lam),
        z: sl * sp + cl * cp * Math.cos(lam)
      };
    }

    function updatePins(R) {
      for (var i = 0; i < regionOrder.length; i += 1) {
        var id = regionOrder[i];
        var btn = pinButtons[id];
        var region = regions[id];
        if (!btn || !region || !region.pin) continue;
        var pr = projectGeo(region.pin.lon, region.pin.lat);
        var x = cx + R * pr.x;
        var y = cy - R * pr.y;
        var visible = pr.z > PIN_MIN_Z && x > -1 && x < cssW + 1 && y > -1 && y < cssH + 1;
        var cache = pinCache[id] || (pinCache[id] = { x: -9999, y: -9999, z: -9, visible: false, side: null, active: null, hovered: null });

        if (Math.abs(x - cache.x) > 0.04 || Math.abs(y - cache.y) > 0.04) {
          btn.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
          cache.x = x;
          cache.y = y;
        }
        cache.z = pr.z;

        if (cache.visible !== visible) {
          cache.visible = visible;
          btn.classList.toggle("is-visible", visible);
          if (visible) {
            btn.removeAttribute("aria-hidden");
            btn.tabIndex = 0;
          } else {
            btn.setAttribute("aria-hidden", "true");
            btn.tabIndex = -1;
          }
        }

        var side = x > cssW * 0.5 ? "left" : "right";
        if (cache.side !== side) { cache.side = side; btn.setAttribute("data-side", side); }

        var isAct = activeId === id;
        if (cache.active !== isAct) {
          cache.active = isAct;
          btn.classList.toggle("is-active", isAct);
          btn.classList.toggle("is-selected", isAct);
        }
        var isHov = hoverId === id;
        if (cache.hovered !== isHov) {
          cache.hovered = isHov;
          btn.classList.toggle("is-hovered", isHov);
        }
      }
    }

    function syncStageStoryAttrs() {
      stage.classList.toggle("has-active-story", !!activeId);
      if (activeId) stage.setAttribute("data-active-region", activeId);
      else stage.removeAttribute("data-active-region");
      if (hoverId) stage.setAttribute("data-hovered-region", hoverId);
      else stage.removeAttribute("data-hovered-region");
      stage.classList.toggle("is-over-story", !!hoverId);
    }

    /* ---- WebGL draw --------------------------------------------------------- */

    function maskTarget(id) {
      if (id === "burundi") return ["A", 0];
      if (id === "india") return ["A", 1];
      if (id === "dubai") return ["A", 2];
      if (id === "london") return ["B", 0];
      if (id === "ethiopia") return ["B", 1];
      return null;
    }

    function drawWebGL(now) {
      var gl = glState.gl;
      var u = glState.uniforms;
      if (!gl || !u) return;
      var R = currentRadius();

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(glState.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, glState.vbo);
      gl.enableVertexAttribArray(glState.aPos);
      gl.vertexAttribPointer(glState.aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glState.dayTex);
      gl.uniform1i(u.uDay, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, glState.overlayTex);
      gl.uniform1i(u.uOverlay, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, glState.maskATex);
      gl.uniform1i(u.uMaskA, 2);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, glState.maskBTex);
      gl.uniform1i(u.uMaskB, 3);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, glState.cloudTex);
      gl.uniform1i(u.uClouds, 4);

      gl.uniform2f(u.uCenter, canvas.width * 0.5, canvas.height * 0.5);
      gl.uniform1f(u.uRadius, R * dpr);
      gl.uniform1f(u.uLon0, view.lon * DEG);
      gl.uniform1f(u.uLat0, view.lat * DEG);
      gl.uniform1f(u.uTime, reduced ? 0 : now / 1000);
      // Fade the baked overlay gently at deep zoom so the high-res Earth detail leads; borders stay legible.
      gl.uniform1f(u.uOverlayOpacity, layerVisibility.borders ? clamp(1 / (1 + Math.max(0, view.zoom - 1.2) * 0.22), 0.55, 1) : 0);
      gl.uniform1f(u.uCloudAmount, cloudAvailable ? cloudLevel : 0);

      var aA = [0, 0, 0], aB = [0, 0, 0], hA = [0, 0, 0], hB = [0, 0, 0];
      var activeColor = [0.95, 0.82, 0.62];
      var hoverColor = [0.95, 0.82, 0.62];
      if (activeId) {
        var tA = maskTarget(activeId);
        if (tA) { if (tA[0] === "A") aA[tA[1]] = 1; else aB[tA[1]] = 1; }
        activeColor = rgb01(accentOf(activeId));
      }
      if (hoverId && hoverId !== activeId) {
        var tH = maskTarget(hoverId);
        if (tH) { if (tH[0] === "A") hA[tH[1]] = 1; else hB[tH[1]] = 1; }
        hoverColor = rgb01(accentOf(hoverId));
      }
      gl.uniform3fv(u.uActiveA, aA);
      gl.uniform3fv(u.uActiveB, aB);
      gl.uniform3fv(u.uHoverA, hA);
      gl.uniform3fv(u.uHoverB, hB);
      gl.uniform3fv(u.uActiveColor, activeColor);
      gl.uniform3fv(u.uHoverColor, hoverColor);

      var baseRim = [1.0, 0.69, 0.40];
      var rim = baseRim;
      if (activeId) {
        var ac = rgb01(accentOf(activeId));
        rim = [lerp(baseRim[0], ac[0], 0.38), lerp(baseRim[1], ac[1], 0.38), lerp(baseRim[2], ac[2], 0.38)];
      } else if (hoverId) {
        var hc = rgb01(accentOf(hoverId));
        rim = [lerp(baseRim[0], hc[0], 0.2), lerp(baseRim[1], hc[1], 0.2), lerp(baseRim[2], hc[2], 0.2)];
      }
      gl.uniform3fv(u.uRimTint, rim);

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /* ---- Canvas-2D fallback draw ------------------------------------------- */

    function drawFallback(now) {
      var ctx = fctx;
      if (!ctx) return;
      var R = currentRadius();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      // Outer atmosphere halo.
      var halo = ctx.createRadialGradient(cx, cy, R * 0.84, cx, cy, R * 1.24);
      halo.addColorStop(0, "rgba(255,196,140,0)");
      halo.addColorStop(0.33, "rgba(255,186,120,0.22)");
      halo.addColorStop(0.44, "rgba(255,170,100,0.20)");
      halo.addColorStop(0.6, "rgba(88,132,224,0.14)");
      halo.addColorStop(0.82, "rgba(70,112,200,0.05)");
      halo.addColorStop(1, "rgba(60,100,190,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, cssW, cssH);

      var c = {
        cx: cx, cy: cy, R: R,
        cl: Math.cos(view.lon * DEG), sl: Math.sin(view.lon * DEG),
        cp0: Math.cos(view.lat * DEG), sp0: Math.sin(view.lat * DEG)
      };

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.clip();

      var ocean = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.44, R * 0.05, cx, cy, R * 1.08);
      ocean.addColorStop(0, "#2a5c76");
      ocean.addColorStop(0.42, "#153c5b");
      ocean.addColorStop(0.78, "#0b2542");
      ocean.addColorStop(1, "#05142a");
      ctx.fillStyle = ocean;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      var vg = ensureVectorGeo();

      // Graticule.
      ctx.beginPath();
      for (var gi = 0; gi < vg.grat.length; gi += 1) strokeFrontRuns(ctx, vg.grat[gi], c);
      ctx.strokeStyle = "rgba(170,200,240,0.14)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Land fill + warm coastline.
      ctx.beginPath();
      for (var li = 0; li < vg.land.length; li += 1) {
        var shape = vg.land[li];
        for (var lr = 0; lr < shape.length; lr += 1) {
          var pts = clipFillRing(shape[lr], c);
          if (!pts) continue;
          ctx.moveTo(pts[0], pts[1]);
          for (var pk = 2; pk < pts.length; pk += 2) ctx.lineTo(pts[pk], pts[pk + 1]);
          ctx.closePath();
        }
      }
      var landGrad = ctx.createLinearGradient(0, cy - R, 0, cy + R);
      landGrad.addColorStop(0, "#3a6661");
      landGrad.addColorStop(0.55, "#28524f");
      landGrad.addColorStop(1, "#173b42");
      ctx.fillStyle = landGrad;
      ctx.fill("evenodd");

      ctx.beginPath();
      for (var ci = 0; ci < vg.land.length; ci += 1) {
        for (var cj = 0; cj < vg.land[ci].length; cj += 1) strokeFrontRuns(ctx, vg.land[ci][cj], c);
      }
      ctx.strokeStyle = "rgba(255,235,198,0.68)";
      ctx.lineWidth = 0.85;
      ctx.lineJoin = "round";
      ctx.stroke();

      // Passive borders.
      ctx.beginPath();
      for (var pbi = 0; pbi < vg.passive.length; pbi += 1) strokeFrontRuns(ctx, vg.passive[pbi], c);
      ctx.strokeStyle = "rgba(176,204,242,0.36)";
      ctx.lineWidth = 0.7;
      ctx.stroke();

      // Story countries.
      for (var si = 0; si < story.length; si += 1) {
        var st = story[si];
        var sr = vg.story[st.regionId];
        if (!sr) continue;
        var isA = activeId === st.regionId;
        var isH = hoverId === st.regionId;

        ctx.beginPath();
        var any = false;
        for (var spi = 0; spi < sr.length; spi += 1) {
          for (var sri = 0; sri < sr[spi].length; sri += 1) {
            var spts = clipFillRing(sr[spi][sri], c);
            if (!spts) continue;
            ctx.moveTo(spts[0], spts[1]);
            for (var sk = 2; sk < spts.length; sk += 2) ctx.lineTo(spts[sk], spts[sk + 1]);
            ctx.closePath();
            any = true;
          }
        }
        ctx.save();
        if (isA || isH) {
          ctx.shadowColor = rgbaColor(st.accent, 0.9);
          ctx.shadowBlur = isA ? 16 : 9;
        }
        ctx.fillStyle = rgbaColor(st.accent, isA ? 0.74 : isH ? 0.64 : 0.46);
        if (any) ctx.fill("evenodd");
        ctx.restore();

        ctx.beginPath();
        for (var s2 = 0; s2 < sr.length; s2 += 1) {
          for (var s3 = 0; s3 < sr[s2].length; s3 += 1) strokeFrontRuns(ctx, sr[s2][s3], c);
        }
        ctx.strokeStyle = isA || isH ? "rgba(255,249,234,0.98)" : "rgba(255,243,221,0.9)";
        ctx.lineWidth = isA ? 1.9 : isH ? 1.6 : 1.25;
        ctx.stroke();
      }

      // Sun sheen from upper-left, dusk falloff lower-right.
      var sheen = ctx.createRadialGradient(cx - R * 0.46, cy - R * 0.52, R * 0.05, cx - R * 0.3, cy - R * 0.25, R * 1.55);
      sheen.addColorStop(0, "rgba(255,240,212,0.22)");
      sheen.addColorStop(0.3, "rgba(255,224,180,0.06)");
      sheen.addColorStop(0.62, "rgba(0,0,0,0)");
      sheen.addColorStop(1, "rgba(2,8,22,0.58)");
      ctx.fillStyle = sheen;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      var rimGrad = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
      rimGrad.addColorStop(0, "rgba(255,190,130,0)");
      rimGrad.addColorStop(0.86, "rgba(255,190,130,0.04)");
      rimGrad.addColorStop(1, "rgba(255,200,150,0.28)");
      ctx.fillStyle = rimGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      ctx.restore();

      // Limb ring.
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(0.5, R - 0.8), 0, TAU);
      ctx.strokeStyle = "rgba(255,221,178,0.62)";
      ctx.lineWidth = 1.35;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R + 0.6, 0, TAU);
      ctx.strokeStyle = "rgba(142,180,244,0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    /* ---- 2D overlay: great-circle threads + cartographic labels ------------ */

    function drawRoutes(ctx, R, tSec) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (var i = 0; i < routeArcs.length; i += 1) {
        var arc = routeArcs[i];
        var hot = activeId === arc.a || activeId === arc.b || hoverId === arc.a || hoverId === arc.b;
        ctx.beginPath();
        var pen = false;
        for (var k = 0; k < arc.points.length; k += 1) {
          var pt = arc.points[k];
          var pr = projectGeo(pt.lon, pt.lat);
          if (pr.z > 0.02) {
            var rr = R * (1 + pt.lift);
            var x = cx + rr * pr.x;
            var y = cy - rr * pr.y;
            if (!pen) { ctx.moveTo(x, y); pen = true; }
            else ctx.lineTo(x, y);
          } else {
            pen = false;
          }
        }
        ctx.save();
        ctx.strokeStyle = hot ? "rgba(255,228,178,0.32)" : "rgba(247,211,152,0.17)";
        ctx.lineWidth = hot ? 3.2 : 2.4;
        ctx.shadowColor = "rgba(255,205,130,0.55)";
        ctx.shadowBlur = 7;
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.setLineDash([1.8, 5.6]);
        ctx.lineDashOffset = reduced ? 0 : -(tSec * 15) % 7.4;
        ctx.strokeStyle = hot ? "rgba(255,236,198,0.92)" : "rgba(248,214,158,0.6)";
        ctx.lineWidth = hot ? 1.55 : 1.15;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawTracked(ctx, text, x, y, tracking) {
      var chars = String(text).split("");
      var widths = [];
      var total = 0;
      var i;
      for (i = 0; i < chars.length; i += 1) {
        var w = ctx.measureText(chars[i]).width;
        widths.push(w);
        total += w;
      }
      total += tracking * (chars.length - 1);
      var startX = x - total / 2;
      ctx.textAlign = "left";
      for (i = 0; i < chars.length; i += 1) {
        ctx.fillText(chars[i], startX, y);
        startX += widths[i] + tracking;
      }
      ctx.textAlign = "center";
    }

    function drawLabels(ctx, R) {
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      var placed = [];
      var pi, px, py;
      for (pi = 0; pi < regionOrder.length; pi += 1) {
        var pid = regionOrder[pi];
        var pin = regions[pid] && regions[pid].pin;
        if (!pin) continue;
        var pp = projectGeo(pin.lon, pin.lat);
        if (pp.z <= PIN_MIN_Z) continue;
        px = cx + R * pp.x;
        py = cy - R * pp.y;
        placed.push(px > cssW * 0.5 ? { x: px - 122, y: py - 18, w: 122, h: 40 } : { x: px, y: py - 18, w: 122, h: 40 });
      }
      function overlaps(box) {
        for (var b = 0; b < placed.length; b += 1) {
          var rr = placed[b];
          if (!(box.x + box.w < rr.x || box.x > rr.x + rr.w || box.y + box.h < rr.y || box.y > rr.y + rr.h)) return true;
        }
        return false;
      }

      // Ocean names.
      ctx.font = '500 9px "IBM Plex Mono", ui-monospace, "Courier New", monospace';
      for (var oi = 0; oi < oceanLabels.length; oi += 1) {
        var ol = oceanLabels[oi];
        var op = projectGeo(ol.lon, ol.lat);
        if (op.z < 0.3) continue;
        var ox = cx + R * op.x;
        var oy = cy - R * op.y;
        var obox = { x: ox - 64, y: oy - 10, w: 128, h: 20 };
        if (overlaps(obox)) continue;
        var ofade = clamp((op.z - 0.3) / 0.35, 0, 1);
        ctx.fillStyle = "rgba(208,226,251," + (0.44 * ofade).toFixed(3) + ")";
        ctx.shadowColor = "rgba(2,7,18,0.7)";
        ctx.shadowBlur = 4;
        drawTracked(ctx, String(ol.name).toUpperCase(), ox, oy, 2.3);
        ctx.shadowBlur = 0;
        placed.push(obox);
      }

      // Continent / region names while the view is wide.
      if (view.zoom < 1.24) {
        ctx.font = '600 8.5px "IBM Plex Mono", ui-monospace, "Courier New", monospace';
        for (var rli = 0; rli < regionLabels.length; rli += 1) {
          var rl = regionLabels[rli];
          var rp = projectGeo(rl.lon, rl.lat);
          if (rp.z < 0.34) continue;
          var rx = cx + R * rp.x;
          var ry = cy - R * rp.y;
          var rbox = { x: rx - 48, y: ry - 9, w: 96, h: 18 };
          if (overlaps(rbox)) continue;
          var rfade = clamp((rp.z - 0.34) / 0.35, 0, 1);
          ctx.fillStyle = "rgba(242,220,186," + (0.26 * rfade).toFixed(3) + ")";
          ctx.shadowColor = "rgba(2,7,18,0.6)";
          ctx.shadowBlur = 3;
          drawTracked(ctx, String(rl.name).toUpperCase(), rx, ry, 2.7);
          ctx.shadowBlur = 0;
          placed.push(rbox);
        }
      }

      // Passive country names fade in with zoom.
      if (view.zoom >= 1.14) {
        ctx.font = '600 10px "Source Sans 3", "Segoe UI", system-ui, sans-serif';
        for (var cli = 0; cli < countryLabels.length; cli += 1) {
          var cl = countryLabels[cli];
          var minZoom = cl.minZoom != null ? cl.minZoom : 1.6;
          var threshold = 1.15 + (minZoom - 1.35) * 0.24;
          if (view.zoom < threshold) continue;
          var cp = projectGeo(cl.lon, cl.lat);
          if (cp.z < 0.42) continue;
          var tx = cx + R * cp.x;
          var ty = cy - R * cp.y;
          var tw = ctx.measureText(cl.name).width;
          var cbox = { x: tx - tw / 2 - 5, y: ty - 9, w: tw + 10, h: 18 };
          if (overlaps(cbox)) continue;
          var cfade = clamp((cp.z - 0.42) / 0.3, 0, 1);
          ctx.fillStyle = "rgba(220,234,252," + (0.58 * cfade).toFixed(3) + ")";
          ctx.shadowColor = "rgba(2,7,18,0.8)";
          ctx.shadowBlur = 4;
          ctx.fillText(cl.name, tx, ty + 0.5);
          ctx.shadowBlur = 0;
          placed.push(cbox);
        }
      }
      ctx.restore();
    }

    function drawOverlay(now) {
      if (!octx) return;
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.clearRect(0, 0, cssW, cssH);
      if (!layerVisibility.routes && !layerVisibility.labels) return;
      var R = currentRadius();
      var tSec = reduced ? 0 : now / 1000;
      if (layerVisibility.routes && routeArcs.length) drawRoutes(octx, R, tSec);
      if (layerVisibility.labels) drawLabels(octx, R);
    }

    /* ---- render ------------------------------------------------------------ */

    function render(now) {
      if (destroyed) return;
      var t0 = performance.now();
      var ts = typeof now === "number" ? now : t0;
      renderCount += 1;
      dirty = false;
      if (mode === "webgl" && glState) drawWebGL(ts);
      else if (fctx) drawFallback(ts);
      drawOverlay(ts);
      updatePins(currentRadius());
      var ms = performance.now() - t0;
      perf.lastRenderMs = ms;
      perf.avgRenderMs = perf.samples ? perf.avgRenderMs * 0.88 + ms * 0.12 : ms;
      if (ms > perf.maxRenderMs) perf.maxRenderMs = ms;
      perf.samples += 1;
      lastRenderedCam = cameraKey();
    }


    /* ---- interaction primitives ------------------------------------------- */

    var pointers = new Map();
    var drag = null;
    var pinch = null;
    var lastRenderedCam = "";
    var pendingClickTimer = 0;
    var pendingClick = null;
    var lastTap = null;

    function cameraKey() {
      return view.lon.toFixed(4) + "|" + view.lat.toFixed(4) + "|" + view.zoom.toFixed(4);
    }

    function pointFromEvent(e) {
      var rect = stage.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top, clientX: e.clientX, clientY: e.clientY };
    }

    function pointInsideStage(clientX, clientY) {
      var rect = stage.getBoundingClientRect();
      return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    }

    function touchCooldown(ms) {
      var until = performance.now() + (ms == null ? COOLDOWN : ms);
      if (until > holdUntil) holdUntil = until;
    }

    function markInteracted() {
      interacted = true;
    }

    function setHover(id, point) {
      if (id && !regions[id]) id = null;
      var next = id || null;
      var changed = next !== hoverId;
      hoverId = next;
      if (changed) {
        stage.classList.toggle("is-over-story", !!hoverId);
        if (hoverId) stage.setAttribute("data-hovered-region", hoverId);
        else stage.removeAttribute("data-hovered-region");
        for (var i = 0; i < regionOrder.length; i += 1) {
          var rid = regionOrder[i];
          var b = pinButtons[rid];
          var cache = pinCache[rid];
          if (!b || !cache) continue;
          var hov = hoverId === rid;
          if (cache.hovered !== hov) {
            cache.hovered = hov;
            b.classList.toggle("is-hovered", hov);
          }
        }
      }
      if (typeof opts.onHover === "function") {
        if (hoverId && point) {
          try {
            opts.onHover(hoverId, { x: point.x, y: point.y, clientX: point.clientX, clientY: point.clientY });
          } catch (err) {
            lastGlError = "onHover: " + (err && err.message ? err.message : String(err));
          }
        } else if (!hoverId && changed) {
          try { opts.onHover(null, null); } catch (err) { lastGlError = "onHover: " + (err && err.message ? err.message : String(err)); }
        }
      }
      if (changed) {
        dirty = true;
        requestFrame();
      }
    }

    function hoverFromPointer(e) {
      var rect = stage.getBoundingClientRect();
      var sx = e.clientX - rect.left;
      var sy = e.clientY - rect.top;
      var pinEl = e.target && e.target.closest ? e.target.closest("[data-globe-pin]") : null;
      if (pinEl) {
        var pid = pinEl.getAttribute("data-globe-pin");
        if (pid && regions[pid]) {
          setHover(pid, { x: sx, y: sy, clientX: e.clientX, clientY: e.clientY });
          return;
        }
      }
      var hit = hitStoryAt(sx, sy);
      if (hit) setHover(hit, { x: sx, y: sy, clientX: e.clientX, clientY: e.clientY });
      else if (hoverId !== null) setHover(null, null);
    }

    function hitStoryAt(sx, sy) {
      var R = currentRadius();
      if (R <= 0) return null;
      var nx = (sx - cx) / R;
      var ny = (cy - sy) / R;
      var r2 = nx * nx + ny * ny;
      if (r2 > 1) return null;
      var z = Math.sqrt(Math.max(0, 1 - r2));
      var sl = Math.sin(view.lat * DEG);
      var cl = Math.cos(view.lat * DEG);
      var lat = Math.asin(clamp(z * sl + ny * cl, -1, 1)) / DEG;
      var lon = normLon(view.lon + Math.atan2(nx, z * cl - ny * sl) / DEG);
      for (var s = 0; s < hitShapes.length; s += 1) {
        var hs = hitShapes[s];
        for (var p = 0; p < hs.polygons.length; p += 1) {
          var hp = hs.polygons[p];
          var bb = hp.bbox;
          if (lon < bb.west || lon > bb.east || lat < bb.south || lat > bb.north) continue;
          var inside = false;
          for (var r = 0; r < hp.rings.length; r += 1) {
            if (pointInRing(hp.rings[r], lon, lat)) inside = !inside;
          }
          if (inside) return hs.regionId;
        }
      }
      return null;
    }

    function hitStoryAtClient(clientX, clientY) {
      var rect = stage.getBoundingClientRect();
      return hitStoryAt(clientX - rect.left, clientY - rect.top);
    }

    function geoFromScreen(sx, sy, maxR) {
      var R = currentRadius();
      if (R <= 0) return null;
      var nx = (sx - cx) / R;
      var ny = (cy - sy) / R;
      var r2 = nx * nx + ny * ny;
      var lim = maxR == null ? 1 : maxR;
      if (r2 > lim * lim) return null;
      var z = Math.sqrt(Math.max(0, 1 - r2));
      var sl = Math.sin(view.lat * DEG);
      var cl = Math.cos(view.lat * DEG);
      return {
        lon: normLon(view.lon + Math.atan2(nx, z * cl - ny * sl) / DEG),
        lat: Math.asin(clamp(z * sl + ny * cl, -1, 1)) / DEG
      };
    }

    // Camera centre so that the geo point projects onto screen position (sx, sy) at newZoom.
    function centreForAnchor(geo, sx, sy, newZoom) {
      if (!geo) return null;
      var R = Math.max(0.0001, baseR * newZoom);
      var X = (sx - cx) / R;
      var Y = (cy - sy) / R;
      var rr = X * X + Y * Y;
      if (rr > 0.86 * 0.86) return null;
      var z = Math.sqrt(1 - rr);
      // Solve the inverse orthographic equations exactly:
      //   sin(latP) = z sin(lat0) + Y cos(lat0)
      //   lonP = lon0 + atan2(X, z cos(lat0) - Y sin(lat0))
      var phiP = geo.lat * DEG;
      var Rz = Math.sqrt(Y * Y + z * z);
      if (Rz < 0.0001) return null;
      var ratio = Math.sin(phiP) / Rz;
      if (ratio < -1 || ratio > 1) return null;
      var psi = Math.asin(ratio);
      var delta = Math.atan2(Y, z);
      var latRad = psi - delta;
      // keep the camera latitude in range; alternate branch if needed
      if (latRad > Math.PI / 2 || latRad < -Math.PI / 2) latRad = Math.PI - psi - delta;
      var cLat = latRad / DEG;
      if (!isFinite(cLat) || cLat > 89.9 || cLat < -89.9) return null;
      var denom = z * Math.cos(latRad) - Y * Math.sin(latRad);
      var cLon = normLon(geo.lon - Math.atan2(X, denom) / DEG);
      return { lon: cLon, lat: clamp(cLat, -LAT_LIMIT, LAT_LIMIT) };
    }

    function applyZoomAtScreen(sx, sy, nextZoom) {
      var nz = clamp(nextZoom, ZOOM_MIN, zoomMax);
      if (Math.abs(nz - view.zoom) < 0.00008) return false;
      var geo = geoFromScreen(sx, sy, 0.97);
      var c = geo ? centreForAnchor(geo, sx, sy, nz) : null;
      view.zoom = nz;
      if (c) { view.lon = c.lon; view.lat = c.lat; }
      return true;
    }

    function emitCountryClick(id) {
      if (typeof opts.onCountryClick !== "function") return;
      try { opts.onCountryClick(id); } catch (err) { lastGlError = "onCountryClick: " + (err && err.message ? err.message : String(err)); }
    }

    function clearPendingClick() {
      if (pendingClickTimer) { clearTimeout(pendingClickTimer); pendingClickTimer = 0; }
      pendingClick = null;
    }

    function schedulePendingClick(id) {
      clearPendingClick();
      pendingClick = { id: id };
      pendingClickTimer = setTimeout(function () {
        pendingClickTimer = 0;
        var pc = pendingClick;
        pendingClick = null;
        if (!pc || destroyed) return;
        touchCooldown(COOLDOWN);
        emitCountryClick(pc.id);
      }, TAP_CLICK_DELAY);
    }

    function triggerDoubleTapZoom(sx, sy) {
      var geo = geoFromScreen(sx, sy, 0.97);
      var tz = clamp(view.zoom * DOUBLE_TAP_FACTOR, ZOOM_MIN, zoomMax);
      if (Math.abs(tz - view.zoom) < 0.0001 && !geo) return;
      interacted = true;
      inertia = null;
      var toLon = geo ? geo.lon : view.lon;
      var toLat = geo ? clamp(geo.lat, -LAT_LIMIT, LAT_LIMIT) : view.lat;
      startFlight({ kind: "dblclick", toLon: toLon, toLat: toLat, toZoom: tz, duration: reduced ? 0 : 680, hold: DOUBLE_HOLD });
    }

    /* ---- camera moves / flights ------------------------------------------- */

    function cancelFlight(snap) {
      if (!flight) return;
      var f = flight;
      flight = null;
      if (snap) {
        view.lon = normLon(f.toLon);
        view.lat = f.toLat;
        view.zoom = clamp(f.toZoom, ZOOM_MIN, zoomMax);
        holdUntil = Math.max(holdUntil, performance.now() + f.hold);
      }
      if (f.resolve) f.resolve(!!snap);
    }

    function startFlight(spec) {
      cancelFlight(false);
      inertia = null;
      var fromLon = normLon(view.lon);
      var ms = reduced ? 0 : Math.max(0, Number(spec.duration) || 0);
      var now = performance.now();
      var toLon = normLon(spec.toLon);
      var toLat = clamp(spec.toLat, -LAT_LIMIT, LAT_LIMIT);
      var toZoom = clamp(spec.toZoom, ZOOM_MIN, zoomMax);
      if (ms <= 0) {
        view.lon = toLon;
        view.lat = toLat;
        view.zoom = toZoom;
        holdUntil = Math.max(holdUntil, now + spec.hold);
        dirty = true;
        requestFrame();
        return Promise.resolve(true);
      }
      var fromLat = view.lat;
      var fromZoom = view.zoom;
      var dLon = shortestDelta(fromLon, toLon);
      return new Promise(function (resolve) {
        flight = {
          kind: spec.kind || "move",
          id: spec.id || null,
          start: now,
          duration: ms,
          fromLon: fromLon,
          dLon: dLon,
          fromLat: fromLat,
          toLat: toLat,
          fromZoom: fromZoom,
          toZoom: toZoom,
          toLon: toLon,
          hold: spec.hold == null ? FOCUS_HOLD : spec.hold,
          resolve: resolve
        };
        dirty = true;
        requestFrame();
      });
    }

    function resolveFlightOptions(duration, extra) {
      var o = {};
      var k;
      if (duration && typeof duration === "object") {
        for (k in duration) if (Object.prototype.hasOwnProperty.call(duration, k)) o[k] = duration[k];
        duration = o.duration;
      }
      if (extra && typeof extra === "object") {
        for (k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k];
      }
      return { duration: duration, opts: o };
    }

    // focusRegion(id, duration?, opts?) — opts: { zoom, pan, hold, kind }
    //   zoom : absolute target zoom (getState().zoom); default per-region ~1.22–1.30
    //   pan  : { lon, lat } absolute view centre, OR { x, y } CSS-px offset of the
    //          pin from the stage centre at arrival (e.g. {x:60,y:-30}); default centre
    //   hold : ms to stay paused after arrival before auto-rotation resumes
    function focusRegion(id, duration, extraOpts) {
      if (!regions[id] || !storyByRegion[id]) return Promise.resolve(false);
      var region = regions[id];
      var pin = region.pin || region.focus;
      if (!pin || !isFinite(pin.lon) || !isFinite(pin.lat)) return Promise.resolve(false);
      var parsed = resolveFlightOptions(duration, extraOpts);
      var o = parsed.opts;
      var ms = parsed.duration == null ? 1000 : Number(parsed.duration);
      if (!isFinite(ms) || ms < 0) ms = 1000;
      interacted = true;
      clearPendingClick();
      lastTap = null;
      var tz = (o.zoom != null && isFinite(Number(o.zoom))) ? Number(o.zoom) : (FOCUS_ZOOM[id] != null ? FOCUS_ZOOM[id] : 1.25);
      tz = clamp(tz, ZOOM_MIN, zoomMax);
      var targetLon = pin.lon;
      var targetLat = pin.lat;
      if (o.pan && typeof o.pan === "object") {
        if (isFinite(Number(o.pan.lon)) && isFinite(Number(o.pan.lat))) {
          targetLon = normLon(Number(o.pan.lon));
          targetLat = clamp(Number(o.pan.lat), -LAT_LIMIT, LAT_LIMIT);
        } else if (isFinite(Number(o.pan.x)) && isFinite(Number(o.pan.y))) {
          // Offset (CSS px) from the stage centre where the pin should land at arrival.
          var px = Number(o.pan.x), py = Number(o.pan.y);
          var maxOff = Math.min(cssW, cssH) * 0.34;
          var mag = Math.hypot(px, py);
          if (mag > maxOff) { px *= maxOff / mag; py *= maxOff / mag; }
          var ctr = centreForAnchor({ lon: pin.lon, lat: pin.lat }, cx + px, cy + py, tz);
          if (ctr) { targetLon = ctr.lon; targetLat = ctr.lat; }
        }
      }
      var hold = (o.hold != null && isFinite(Number(o.hold))) ? Math.max(0, Number(o.hold)) : FOCUS_HOLD;
      return startFlight({
        kind: o.kind || "focus",
        id: id,
        toLon: targetLon,
        toLat: targetLat,
        toZoom: tz,
        duration: ms,
        hold: hold
      });
    }

    // flyToRegion(id, { zoom = 3.8, duration = 1700, pan, hold = 3000 }) -> Promise
    // Cinematic hard-zoom flight. flyToRegion(id, 650) (number) stays compatible
    // with the old focusRegion alias behaviour.
    function flyToRegion(id, options) {
      if (typeof options === "number") return focusRegion(id, options);
      var o = {};
      if (options && typeof options === "object") {
        for (var k in options) if (Object.prototype.hasOwnProperty.call(options, k)) o[k] = options[k];
      }
      if (o.zoom == null) o.zoom = FLY_ZOOM;
      if (o.duration == null) o.duration = FLY_DURATION;
      if (o.hold == null) o.hold = FLY_HOLD;
      o.kind = o.kind || "fly";
      return focusRegion(id, o.duration, o);
    }

    function resetView() {
      interacted = true;
      clearPendingClick();
      lastTap = null;
      autoRotateEnabled = true;
      autoDisabledWhileReduced = false;
      return startFlight({
        kind: "reset",
        toLon: INIT_LON,
        toLat: INIT_LAT,
        toZoom: INIT_ZOOM,
        duration: 680,
        hold: RESET_HOLD
      });
    }

    function zoomBy(factor, duration) {
      interacted = true;
      clearPendingClick();
      lastTap = null;
      var target = clamp(view.zoom * factor, ZOOM_MIN, zoomMax);
      if (Math.abs(target - view.zoom) < 0.0005) {
        touchCooldown(400);
        return Promise.resolve(false);
      }
      return startFlight({
        kind: "zoom",
        toLon: view.lon,
        toLat: view.lat,
        toZoom: target,
        duration: duration == null ? 260 : duration,
        hold: ZOOM_HOLD
      });
    }

    function zoomIn() { return zoomBy(ZOOM_STEP); }
    function zoomOut() { return zoomBy(1 / ZOOM_STEP); }

    function setAutoRotate(on) {
      autoRotateEnabled = !!on;
      if (autoRotateEnabled) {
        autoDisabledWhileReduced = false;
        holdUntil = 0;
        lastTs = 0;
      } else if (reduced) {
        // A caller (e.g. odyssey on load) may switch auto-rotation off because
        // motion is reduced. If the visitor later restores motion, auto-rotation
        // should come back with it. An explicit setAutoRotate(false) in normal
        // motion is left alone.
        autoDisabledWhileReduced = true;
      }
      requestFrame();
      return autoRotateEnabled;
    }

    function setActiveRegion(id) {
      var next = id && regions[id] ? id : null;
      if (next === activeId) {
        syncStageStoryAttrs();
        return;
      }
      activeId = next;
      syncStageStoryAttrs();
      dirty = true;
      requestFrame();
    }

    function setLayers(next) {
      if (next && typeof next.routes === "boolean") layerVisibility.routes = next.routes;
      if (next && typeof next.labels === "boolean") layerVisibility.labels = next.labels;
      if (next && typeof next.borders === "boolean") layerVisibility.borders = next.borders;
      dirty = true;
      requestFrame();
      if (typeof opts.onLayers === "function") {
        try { opts.onLayers(getState().layers); } catch (err) {}
      }
    }

    function setClouds(level) {
      if (level === false) level = 0;
      else if (level === true) level = DEFAULT_CLOUD_LEVEL;
      var n = Number(level);
      if (!isFinite(n)) n = DEFAULT_CLOUD_LEVEL;
      cloudLevel = clamp(n, 0, 1);
      dirty = true;
      requestFrame();
      return cloudLevel;
    }

    function stopMotion() {
      cancelFlight(false);
      inertia = null;
      clearPendingClick();
      lastTap = null;
      lastTs = 0;
      requestFrame();
    }

    function getStoryScreenPoint(id) {
      var region = regions[id];
      if (!region || !region.pin) return null;
      var p = projectGeo(region.pin.lon, region.pin.lat);
      var R = currentRadius();
      var x = cx + R * p.x;
      var y = cy - R * p.y;
      return { x: x, y: y, visible: p.z > PIN_MIN_Z && x > -1 && x < cssW + 1 && y > -1 && y < cssH + 1, z: p.z };
    }

    /* ---- state / diagnostics ---------------------------------------------- */

    function pauseReason(now) {
      if (reduced) return "reduced-motion";
      if (!autoRotateEnabled) return "disabled";
      if (!docVisible) return "hidden";
      if (!inView) return "offscreen";
      if (flight) return "focus";
      if (dragging) return "drag";
      if (inertia) return "inertia";
      if (pointerInside) return "pointer";
      if (pinFocused) return "pin-focus";
      if (now < holdUntil) return "cooldown";
      return null;
    }

    function getState() {
      var now = performance.now();
      return {
        lon: view.lon,
        lat: view.lat,
        zoom: view.zoom,
        autoRotate: autoRotateEnabled && !reduced,
        autoRotateEnabled: autoRotateEnabled,
        autoRotatePaused: pauseReason(now),
        reducedMotion: reduced,
        activeId: activeId,
        hoveredId: hoverId,
        dragging: dragging,
        panning: !!((drag && drag.pan) || (pinch && pinch.panning)),
        width: cssW,
        height: cssH,
        ready: ready,
        renderer: mode,
        mode: mode,
        radius: currentRadius(),
        center: { x: cx, y: cy },
        focusId: flight ? flight.id : null,
        animating: !!(flight || inertia),
        pointerInside: pointerInside,
        inView: inView,
        visible: docVisible && inView,
        layers: { routes: layerVisibility.routes, labels: layerVisibility.labels, borders: layerVisibility.borders },
        zoomRange: [ZOOM_MIN, zoomMax],
        atMinZoom: view.zoom <= ZOOM_MIN + 0.0005,
        atMaxZoom: view.zoom >= zoomMax - 0.0005,
        autoSpeed: autoSpeedAt(view.zoom),
        clouds: cloudAvailable ? cloudLevel : 0,
        cloudsAvailable: cloudAvailable,
        initial: { lon: INIT_LON, lat: INIT_LAT, zoom: INIT_ZOOM },
        glError: lastGlError
      };
    }

    function getPerf() {
      return {
        frames: renderCount,
        lastRenderMs: Number(perf.lastRenderMs.toFixed(3)),
        avgRenderMs: Number(perf.avgRenderMs.toFixed(3)),
        maxRenderMs: Number(perf.maxRenderMs.toFixed(3)),
        samples: perf.samples
      };
    }

    function getDataSummary() {
      var tex = window.EARTH_TEXTURES || {};
      return {
        engine: mode === "webgl" ? "webgl-orthographic-globe" : "canvas2d-vector-globe",
        projection: "orthographic",
        landShapes: landShapes.length,
        landRings: landRings.length,
        storyCountries: story.length,
        storyRegions: story.map(function (s) { return s.regionId; }),
        passiveCountries: passiveCountries.length,
        labels: labelTotal,
        routes: routeArcs.length,
        overlay: mode === "webgl"
          ? { width: OVERLAY_W, height: OVERLAY_H, masks: { width: MASK_W, height: MASK_H, channels: 2 } }
          : null,
        texture: {
          width: tex.width || 0,
          height: tex.height || 0,
          runtimeSource: textureSource,
          meta: textureMeta || null
        },
        clouds: {
          available: cloudAvailable,
          level: cloudAvailable ? cloudLevel : 0,
          source: cloudSource,
          meta: cloudMeta || null
        },
        zoom: { min: ZOOM_MIN, max: zoomMax, initial: INIT_ZOOM, step: ZOOM_STEP },
        renderer: glState ? glState.renderer : "canvas2d",
        webgl: mode === "webgl",
        fallbackReason: fallbackReason
      };
    }

    /* ---- motion preference + fallback switching ---------------------------- */

    function syncReduced() {
      var next = computeReduced();
      if (next === reduced) return;
      reduced = next;
      stage.classList.toggle("is-reduced-motion", reduced);
      if (reduced) {
        inertia = null;
        if (flight) cancelFlight(true);
        dirty = true;
        requestFrame();
      } else {
        if (autoDisabledWhileReduced) {
          autoRotateEnabled = true;
          autoDisabledWhileReduced = false;
        }
        holdUntil = 0;
        lastTs = 0;
        requestFrame();
      }
    }

    function startFallbackEngine(reason) {
      mode = "canvas2d";
      fallbackReason = reason || "webgl-unavailable";
      baseImagePending = false;
      imageGeneration += 1;
      try {
        var c2 = null;
        try { c2 = canvas.getContext("2d"); } catch (e) { c2 = null; }
        if (!c2) {
          var replacement = canvas.cloneNode(false);
          if (canvas.style) canvas.style.display = "none";
          if (canvas.parentNode) canvas.parentNode.insertBefore(replacement, canvas.nextSibling);
          else stage.appendChild(replacement);
          canvas = replacement;
          try { c2 = canvas.getContext("2d"); } catch (e2) { c2 = null; }
        }
        if (!c2) return false;
        fctx = c2;
        glState = null;
        ensureVectorGeo();
        measure();
        stage.setAttribute("data-map-renderer", "canvas2d");
        stage.setAttribute("data-globe-mode", "canvas2d");
        return true;
      } catch (err) {
        lastGlError = "fallback: " + (err && err.message ? err.message : String(err));
        fctx = null;
        return false;
      }
    }

    function onContextLoss(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (destroyed || mode !== "webgl") return;
      lastGlError = "webgl context lost";
      glState = null;
      cancelFlight(false);
      inertia = null;
      if (startFallbackEngine("context-lost")) {
        dirty = true;
        try { render(performance.now()); } catch (e) {}
        markReady();
        requestFrame();
      }
    }


    /* ---- pointer / wheel / keyboard handlers ------------------------------- */

    function onPointerDown(e) {
      if (destroyed) return;
      if (e.button !== undefined && e.button !== 0 && e.button !== 2) return;
      var tgt = e.target;
      if (tgt && tgt.closest && tgt.closest("[data-globe-pin], a, button, input, select, textarea")) return;
      if (e.button === 2 && e.preventDefault) e.preventDefault();
      clearPendingClick();
      cancelFlight(false);
      inertia = null;
      interacted = true;
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      pointers.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY, pointerType: e.pointerType });
      if (e.pointerType !== "touch") pointerInside = true;
      dragging = true;
      stage.classList.add("is-dragging");
      var nowP = performance.now();
      var panMode = e.button === 2 || !!e.shiftKey;
      setHover(null, null);
      if (pointers.size === 1) {
        pinch = null;
        stage.classList.toggle("is-panning", panMode);
        drag = {
          id: e.pointerId,
          startX: e.clientX, startY: e.clientY,
          lastX: e.clientX, lastY: e.clientY,
          lastT: nowP, lastMoveT: 0,
          moved: false,
          pan: panMode,
          doubleTap: !!(opts.doubleClickZoom !== false && lastTap && (nowP - lastTap.t) < DOUBLE_TAP_WINDOW && Math.hypot(e.clientX - lastTap.clientX, e.clientY - lastTap.clientY) < 28),
          vLon: 0, vLat: 0
        };
      } else if (pointers.size >= 2) {
        var pts = [];
        pointers.forEach(function (p) { pts.push(p); });
        var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        var rect = stage.getBoundingClientRect();
        var midX = (pts[0].x + pts[1].x) / 2;
        var midY = (pts[0].y + pts[1].y) / 2;
        var localMidX = midX - rect.left;
        var localMidY = midY - rect.top;
        pinch = {
          startDist: dist, startZoom: view.zoom,
          anchor: geoFromScreen(localMidX, localMidY, 0.95),
          startLocalX: localMidX, startLocalY: localMidY,
          panning: false
        };
        drag = null;
        stage.classList.remove("is-panning");
      }
      requestFrame();
    }

    function onPointerMove(e) {
      if (destroyed) return;
      var tracked = pointers.get(e.pointerId);
      if (tracked) { tracked.x = e.clientX; tracked.y = e.clientY; }

      if (pointers.size >= 2 && pinch) {
        var pts = [];
        pointers.forEach(function (p) { pts.push(p); });
        var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        var rect = stage.getBoundingClientRect();
        var midX = (pts[0].x + pts[1].x) / 2;
        var midY = (pts[0].y + pts[1].y) / 2;
        var localMidX = midX - rect.left;
        var localMidY = midY - rect.top;
        var next = clamp(pinch.startZoom * (dist / pinch.startDist), ZOOM_MIN, zoomMax);
        var c = pinch.anchor ? centreForAnchor(pinch.anchor, localMidX, localMidY, next) : null;
        if (c) {
          view.lon = c.lon;
          view.lat = c.lat;
          view.zoom = next;
          dirty = true;
        } else if (Math.abs(next - view.zoom) > 0.0004) {
          view.zoom = next;
          dirty = true;
          pinch.anchor = geoFromScreen(localMidX, localMidY, 0.95);
        }
        if (Math.hypot(localMidX - pinch.startLocalX, localMidY - pinch.startLocalY) > 2) pinch.panning = true;
        touchCooldown(COOLDOWN);
        if (e.preventDefault) e.preventDefault();
        requestFrame();
        return;
      }

      if (drag && drag.id === e.pointerId && pointers.size === 1) {
        var now = performance.now();
        var dx = e.clientX - drag.lastX;
        var dy = e.clientY - drag.lastY;
        var totalMoved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
        if (!drag.moved && totalMoved > 4) drag.moved = true;
        if (drag.moved) {
          var zf = Math.max(0.7, view.zoom);
          var dLonStep = -(dx * DRAG_LON) / zf;
          var dLatStep = (dy * DRAG_LAT) / zf;
          view.lon = normLon(view.lon + dLonStep);
          view.lat = clamp(view.lat + dLatStep, -LAT_LIMIT, LAT_LIMIT);
          var dt = Math.max(1, now - drag.lastT);
          if (dt < 120) {
            drag.vLon = clamp(dLonStep / dt, -INERTIA_MAX, INERTIA_MAX);
            drag.vLat = clamp(dLatStep / dt, -INERTIA_MAX, INERTIA_MAX);
            drag.lastMoveT = now;
          }
          touchCooldown(COOLDOWN);
          dirty = true;
          requestFrame();
          if (e.preventDefault) e.preventDefault();
        }
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.lastT = now;
        return;
      }

      if (pointers.size === 0 && !dragging && e.pointerType !== "touch") hoverFromPointer(e);
    }

    function endPointer(e) {
      if (destroyed) return;
      if (!pointers.has(e.pointerId)) return;
      var hadPinch = !!pinch;
      var d = drag;
      pointers.delete(e.pointerId);
      try { stage.releasePointerCapture(e.pointerId); } catch (err) {}

      if (pointers.size === 1) {
        pinch = null;
        var rem = null;
        pointers.forEach(function (p) { rem = p; });
        drag = {
          id: rem.id, startX: rem.x, startY: rem.y, lastX: rem.x, lastY: rem.y,
          lastT: performance.now(), lastMoveT: 0, moved: true, pan: false,
          doubleTap: false, vLon: 0, vLat: 0
        };
        stage.classList.remove("is-panning");
        return;
      }
      if (pointers.size > 1) return;

      pinch = null;
      drag = null;
      var wasDragging = dragging;
      dragging = false;
      stage.classList.remove("is-dragging", "is-panning");
      var now = performance.now();
      if (e.pointerType === "touch") pointerInside = false;
      else pointerInside = pointInsideStage(e.clientX, e.clientY);

      var isCancel = e.type === "pointercancel";
      var isTap = !isCancel && wasDragging && d && !hadPinch && !d.moved && !d.pan;

      if (isTap) {
        var rect = stage.getBoundingClientRect();
        var sx = e.clientX - rect.left;
        var sy = e.clientY - rect.top;
        if (d.doubleTap) {
          lastTap = null;
          triggerDoubleTapZoom(sx, sy);
          requestFrame();
          return;
        }
        var hit = hitStoryAt(sx, sy);
        if (hit) {
          setHover(hit, { x: sx, y: sy, clientX: e.clientX, clientY: e.clientY });
          touchCooldown(COOLDOWN);
          if (opts.doubleClickZoom === false) emitCountryClick(hit);
          else schedulePendingClick(hit);
        } else {
          setHover(null, null);
        }
        if (opts.doubleClickZoom !== false) lastTap = { t: now, clientX: e.clientX, clientY: e.clientY };
        requestFrame();
        return;
      }

      if (!isCancel && d && d.moved && !hadPinch && e.pointerType !== "touch" && now - d.lastMoveT < 110 && (Math.abs(d.vLon) > 0.012 || Math.abs(d.vLat) > 0.012) && !reduced) {
        inertia = { vLon: clamp(d.vLon, -INERTIA_MAX, INERTIA_MAX), vLat: clamp(d.vLat, -INERTIA_MAX, INERTIA_MAX) };
        touchCooldown(COOLDOWN + 250);
        requestFrame();
      } else {
        touchCooldown(900);
        requestFrame();
      }
    }

    function onPointerEnter(e) {
      if (e.pointerType === "touch") return;
      pointerInside = true;
    }

    function onPointerLeave(e) {
      if (dragging || pointers.size > 0) return;
      if (e.pointerType === "touch") return;
      pointerInside = false;
      if (hoverId !== null) setHover(null, null);
      requestFrame();
    }

    function onWheel(e) {
      if (destroyed) return;
      if (e.preventDefault) e.preventDefault();
      clearPendingClick();
      cancelFlight(false);
      inertia = null;
      interacted = true;
      lastTap = null;
      if (e.pointerType !== "touch") pointerInside = true;
      var unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
      var dy = clamp(e.deltaY * unit, -260, 260);
      var factor = Math.exp(-dy * 0.0018);
      var next = clamp(view.zoom * factor, ZOOM_MIN, zoomMax);
      if (Math.abs(next - view.zoom) > 0.0001) {
        var rect = stage.getBoundingClientRect();
        var sx = e.clientX - rect.left;
        var sy = e.clientY - rect.top;
        var inside = sx >= 0 && sy >= 0 && sx <= cssW && sy <= cssH;
        if (inside) applyZoomAtScreen(sx, sy, next);
        else view.zoom = next;
        touchCooldown(COOLDOWN);
        dirty = true;
        if (inside) {
          var id = hitStoryAt(sx, sy);
          if (id) setHover(id, { x: sx, y: sy, clientX: e.clientX, clientY: e.clientY });
          else if (hoverId !== null) setHover(null, null);
        }
        requestFrame();
      }
    }

    function onKeyDown(e) {
      if (destroyed) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var tgt = e.target;
      if (tgt && tgt.closest && tgt.closest("button, a, input, select, textarea")) return;
      var key = e.key;
      var used = false;
      if (key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown") {
        cancelFlight(false);
        inertia = null;
        interacted = true;
        clearPendingClick();
        lastTap = null;
        var kStep = Math.max(1, view.zoom * 0.8);
        var stepLon = 4 / kStep;
        var stepLat = 3 / kStep;
        if (key === "ArrowLeft") view.lon = normLon(view.lon - stepLon);
        else if (key === "ArrowRight") view.lon = normLon(view.lon + stepLon);
        else if (key === "ArrowUp") view.lat = clamp(view.lat + stepLat, -LAT_LIMIT, LAT_LIMIT);
        else view.lat = clamp(view.lat - stepLat, -LAT_LIMIT, LAT_LIMIT);
        touchCooldown(COOLDOWN);
        dirty = true;
        used = true;
      } else if (key === "+" || key === "=") {
        zoomIn();
        used = true;
      } else if (key === "-" || key === "_") {
        zoomOut();
        used = true;
      } else if (key === "Home" || key === "0") {
        resetView();
        used = true;
      }
      if (used) {
        if (e.preventDefault) e.preventDefault();
        requestFrame();
      }
    }

    function onVisibility() {
      docVisible = !document.hidden;
      lastTs = 0;
      if (docVisible) requestFrame();
    }

    function onMotionEvent(e) {
      motionOverride = !!(e && e.detail && e.detail.reduced);
      syncReduced();
    }

    function onMediaChange() {
      syncReduced();
    }

    function onIntersect(entries) {
      if (destroyed || !entries || !entries.length) return;
      var e = entries[entries.length - 1];
      var next = !!e.isIntersecting;
      if (next === inView) { if (next) requestFrame(); return; }
      inView = next;
      lastTs = 0;
      if (inView) requestFrame();
    }

    function onResizeEvent() {
      if (destroyed) return;
      var ow = cssW, oh = cssH, od = dpr;
      measure();
      if (ow === cssW && oh === cssH && od === dpr) return;
      dirty = true;
      requestFrame();
    }

    function on(target, type, handler, options) {
      if (!target || !target.addEventListener) return;
      target.addEventListener(type, handler, options);
      listeners.push({ target: target, type: type, handler: handler, options: options });
    }

    function onPin(target, type, handler) {
      target.addEventListener(type, handler);
      pinListeners.push({ target: target, type: type, handler: handler });
    }

    function attachEvents() {
      on(stage, "pointerdown", onPointerDown, false);
      on(stage, "pointermove", onPointerMove, false);
      on(stage, "pointerenter", onPointerEnter, false);
      on(stage, "pointerleave", onPointerLeave, false);
      on(stage, "wheel", onWheel, { passive: false });
      on(stage, "keydown", onKeyDown, false);
      on(stage, "contextmenu", function (e) {
        if (e && e.preventDefault) e.preventDefault();
      }, false);
      on(stage, "dblclick", function (e) {
        if (e && e.preventDefault) e.preventDefault();
      }, false);
      on(window, "pointerup", endPointer, false);
      on(window, "pointercancel", endPointer, false);
      on(window, "resize", onResizeEvent, false);
      on(document, "visibilitychange", onVisibility, false);
      on(document, "moonlit:motion", onMotionEvent, false);
      if (motionQuery) {
        if (motionQuery.addEventListener) on(motionQuery, "change", onMediaChange, false);
        else if (motionQuery.addListener) on(motionQuery, "addListener", onMediaChange, false);
      }

      for (var i = 0; i < regionOrder.length; i += 1) {
        (function (id) {
          var btn = pinButtons[id];
          if (!btn) return;
          onPin(btn, "pointerdown", function () {
            clearPendingClick();
            lastTap = null;
          }, false);
          onPin(btn, "click", function (e) {
            if (destroyed) return;
            if (e && e.preventDefault) e.preventDefault();
            interacted = true;
            var rect = stage.getBoundingClientRect();
            var dot = btn.querySelector(".globe-pin__dot") || btn;
            var dr = dot.getBoundingClientRect();
            var ccx = dr.left + dr.width / 2;
            var ccy = dr.top + dr.height / 2;
            setHover(id, { x: ccx - rect.left, y: ccy - rect.top, clientX: ccx, clientY: ccy });
            touchCooldown(COOLDOWN);
            if (typeof opts.onCountryClick === "function") {
              try { opts.onCountryClick(id); } catch (err) { lastGlError = "onCountryClick: " + (err && err.message ? err.message : String(err)); }
            }
          });
          onPin(btn, "pointerenter", function (e) {
            if (destroyed || dragging || pointers.size > 0) return;
            if (e.pointerType === "touch") return;
            setHover(id, pointFromEvent(e));
          });
          onPin(btn, "focus", function () {
            if (destroyed) return;
            pinFocused = true;
            var rect = stage.getBoundingClientRect();
            var dot = btn.querySelector(".globe-pin__dot") || btn;
            var dr = dot.getBoundingClientRect();
            var ccx = dr.left + dr.width / 2;
            var ccy = dr.top + dr.height / 2;
            setHover(id, { x: ccx - rect.left, y: ccy - rect.top, clientX: ccx, clientY: ccy });
            touchCooldown(250);
            requestFrame();
          });
          onPin(btn, "blur", function () {
            if (destroyed) return;
            pinFocused = false;
            if (hoverId === id) setHover(null, null);
            touchCooldown(700);
            requestFrame();
          });
        })(regionOrder[i]);
      }

      if (mode === "webgl" && canvas) on(canvas, "webglcontextlost", onContextLoss, false);
    }

    function attachObservers() {
      if (window.ResizeObserver) {
        try {
          resizeObserver = new ResizeObserver(function () { onResizeEvent(); });
          resizeObserver.observe(stage);
        } catch (err) { resizeObserver = null; }
      }
      if (window.IntersectionObserver) {
        try {
          intersectionObserver = new IntersectionObserver(onIntersect, { threshold: 0.01 });
          intersectionObserver.observe(stage);
        } catch (err) { intersectionObserver = null; }
      }
      if (window.MutationObserver) {
        try {
          mutationObserver = new MutationObserver(function () { syncReduced(); });
          mutationObserver.observe(docEl, { attributes: true, attributeFilter: ["class"] });
        } catch (err) { mutationObserver = null; }
      }
    }

    /* ---- readiness, rAF loop ------------------------------------------------ */

    function markReady() {
      if (ready || destroyed) return;
      ready = true;
      stage.setAttribute("data-map-ready", "true");
      stage.setAttribute("data-map-renderer", mode);
      stage.setAttribute("data-globe-mode", mode);
    }

    function requestFrame() {
      if (destroyed || rafId) return;
      rafId = requestAnimationFrame(frame);
    }

    function autoSpeedAt(zoom) {
      // Gentle drift at zoom 1 (2.4°/s), slower as the view gets closer to the ground.
      return AUTO_SPEED / (1 + Math.max(0, zoom - 1) * 0.8);
    }

    function autoRotating(now) {
      return !reduced && autoRotateEnabled && !pointerInside && !pinFocused && !dragging && !flight && !inertia && now >= holdUntil;
    }

    function needsLoop(now) {
      if (destroyed || !inView || !docVisible) return false;
      if (flight || inertia || dragging) return true;
      if (!reduced && autoRotateEnabled && !pointerInside && !pinFocused) return true;
      return false;
    }

    function frame(now) {
      rafId = 0;
      if (destroyed) return;
      if (!inView || document.hidden) { lastTs = 0; return; }
      var dt = lastTs ? now - lastTs : 16.67;
      if (dt < 0) dt = 0;
      if (dt > 80) dt = 80;
      lastTs = now;
      var camBefore = lastRenderedCam;
      var resolveNow = null;

      if (flight) {
        var f = flight;
        var t = f.duration > 0 ? clamp((now - f.start) / f.duration, 0, 1) : 1;
        if (t >= 1) {
          view.lon = normLon(f.toLon);
          view.lat = f.toLat;
          view.zoom = clamp(f.toZoom, ZOOM_MIN, zoomMax);
          flight = null;
          holdUntil = Math.max(holdUntil, now + f.hold);
          resolveNow = f.resolve;
        } else {
          var e = easeInOutCubic(t);
          view.lon = normLon(f.fromLon + f.dLon * e);
          view.lat = lerp(f.fromLat, f.toLat, e);
          view.zoom = f.fromZoom * Math.pow(f.toZoom / f.fromZoom, e);
          if (view.zoom > zoomMax) view.zoom = zoomMax;
        }
      } else if (inertia) {
        view.lon = normLon(view.lon + inertia.vLon * dt);
        view.lat = clamp(view.lat + inertia.vLat * dt, -LAT_LIMIT, LAT_LIMIT);
        var decay = Math.pow(INERTIA_DECAY, dt / 16.67);
        inertia.vLon *= decay;
        inertia.vLat *= decay;
        if (Math.abs(inertia.vLon) + Math.abs(inertia.vLat) < INERTIA_MIN) inertia = null;
      } else if (autoRotating(now)) {
        view.lon = normLon(view.lon + autoSpeedAt(view.zoom) * (dt / 1000));
      }

      var camChanged = cameraKey() !== camBefore;
      if (camChanged || dirty) render(now);

      if (camChanged && typeof opts.onCamera === "function") {
        try { opts.onCamera(getState()); } catch (err) { lastGlError = "onCamera: " + (err && err.message ? err.message : String(err)); }
      }
      if (resolveNow && !camChanged && typeof opts.onCamera === "function") {
        try { opts.onCamera(getState()); } catch (err2) { lastGlError = "onCamera: " + (err2 && err2.message ? err2.message : String(err2)); }
      }
      if (resolveNow) resolveNow(true);
      if (destroyed) return;
      if (needsLoop(now)) {
        if (!rafId) rafId = requestAnimationFrame(frame);
      } else if (!rafId) {
        lastTs = 0;
      }
    }

    /* ---- base texture load -------------------------------------------------- */

    function loadBaseImage() {
      var tex = window.EARTH_TEXTURES;
      if (!tex || !tex.day) { baseImagePending = false; return; }
      var gen = ++imageGeneration;
      var pending = 1;
      var settled = false;

      function settle() {
        if (settled || destroyed || gen !== imageGeneration) return;
        settled = true;
        baseImagePending = false;
        try { render(performance.now()); } catch (e) {}
        markReady();
        requestFrame();
      }

      var dayImg = new Image();
      dayImg.decoding = "async";
      dayImg.onload = function () {
        if (destroyed || gen !== imageGeneration || mode !== "webgl" || !glState) return;
        try {
          uploadDayTexture(dayImg);
          textureSource = "nasa-blue-marble-2002";
        } catch (err) {
          lastGlError = "texture: " + (err && err.message ? err.message : String(err));
          textureSource = "procedural";
        }
        pending -= 1;
        if (pending === 0) settle();
      };
      dayImg.onerror = function () {
        if (destroyed || gen !== imageGeneration) return;
        textureSource = "procedural";
        pending -= 1;
        if (pending === 0) settle();
      };

      if (tex.clouds) {
        pending += 1;
        var cloudImg = new Image();
        cloudImg.decoding = "async";
        cloudImg.onload = function () {
          if (destroyed || gen !== imageGeneration || mode !== "webgl" || !glState) return;
          try {
            uploadCloudTexture(cloudImg);
            cloudAvailable = true;
            cloudSource = "procedural-clouds";
          } catch (err) {
            lastGlError = "clouds: " + (err && err.message ? err.message : String(err));
            cloudAvailable = false;
            cloudSource = "none";
          }
          pending -= 1;
          if (pending === 0) settle();
        };
        cloudImg.onerror = function () {
          cloudAvailable = false;
          cloudSource = "none";
          pending -= 1;
          if (pending === 0) settle();
        };
        try { cloudImg.src = tex.clouds; } catch (err) {
          cloudAvailable = false;
          cloudSource = "none";
          pending -= 1;
          if (pending === 0) settle();
        }
      }

      try {
        dayImg.src = tex.day;
      } catch (err) {
        pending = 0;
        textureSource = "procedural";
        settle();
      }
    }

    /* ---- destroy ----------------------------------------------------------- */

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
      cancelFlight(false);
      inertia = null;
      clearPendingClick();
      lastTap = null;
      pointers.clear();
      drag = null;
      pinch = null;
      dragging = false;
      pointerInside = false;
      pinFocused = false;
      for (var i = 0; i < listeners.length; i += 1) {
        var l = listeners[i];
        try { l.target.removeEventListener(l.type, l.handler, l.options); } catch (e) {}
      }
      listeners.length = 0;
      for (var j = 0; j < pinListeners.length; j += 1) {
        var pl = pinListeners[j];
        try { pl.target.removeEventListener(pl.type, pl.handler); } catch (e) {}
      }
      pinListeners.length = 0;
      if (resizeObserver) { try { resizeObserver.disconnect(); } catch (e) {} resizeObserver = null; }
      if (intersectionObserver) { try { intersectionObserver.disconnect(); } catch (e) {} intersectionObserver = null; }
      if (mutationObserver) { try { mutationObserver.disconnect(); } catch (e) {} mutationObserver = null; }
      for (var pk in pinButtons) {
        if (!Object.prototype.hasOwnProperty.call(pinButtons, pk)) continue;
        var btn = pinButtons[pk];
        btn.classList.remove("is-visible", "is-hovered", "is-active", "is-selected");
        btn.style.transform = "";
        btn.setAttribute("aria-hidden", "true");
        btn.tabIndex = -1;
      }
      stage.classList.remove("is-dragging", "is-panning", "is-over-story", "has-active-story", "is-reduced-motion");
      stage.removeAttribute("data-hovered-region");
      stage.removeAttribute("data-active-region");
      stage.setAttribute("data-map-ready", "false");
      if (createdOverlay && overlayCanvas && overlayCanvas.parentNode) overlayCanvas.parentNode.removeChild(overlayCanvas);
      if (createdPinLayer && pinLayer && pinLayer.parentNode) pinLayer.parentNode.removeChild(pinLayer);
      if (window.AtlasMap && window.AtlasMap._instance === api) window.AtlasMap._instance = null;
    }

    /* ---- boot --------------------------------------------------------------- */

    var api = {
      focusRegion: focusRegion,
      flyToRegion: flyToRegion,
      resetView: resetView,
      zoomIn: zoomIn,
      zoomOut: zoomOut,
      setActiveRegion: setActiveRegion,
      setAutoRotate: setAutoRotate,
      setLayers: setLayers,
      setClouds: setClouds,
      stopMotion: stopMotion,
      getState: getState,
      getRenderCount: function () { return renderCount; },
      getStoryScreenPoint: getStoryScreenPoint,
      getDataSummary: getDataSummary,
      getPerf: getPerf,
      destroy: destroy
    };

    stage.setAttribute("data-map-ready", "false");
    stage.classList.toggle("is-reduced-motion", reduced);
    measure();

    var webglOK = false;
    if (mode !== "canvas2d") {
      try { webglOK = !!setupWebGL(); } catch (err) {
        lastGlError = "webgl: " + (err && err.message ? err.message : String(err));
        webglOK = false;
      }
    }
    if (webglOK) {
      mode = "webgl";
      bakeAndUploadOverlay();
      try {
        uploadDayTexture(bakeProceduralDay());
        textureSource = "procedural";
      } catch (err) {
        lastGlError = "procedural texture: " + (err && err.message ? err.message : String(err));
      }
    } else {
      if (!startFallbackEngine(fallbackReason || "webgl-unavailable")) {
        throw new Error("AtlasMap: WebGL is unavailable and the Canvas 2D fallback could not start.");
      }
      mode = "canvas2d";
    }

    stage.setAttribute("data-map-renderer", mode);
    stage.setAttribute("data-globe-mode", mode);

    var hasBaseImage = mode === "webgl" && !!(window.EARTH_TEXTURES && window.EARTH_TEXTURES.day);
    baseImagePending = hasBaseImage;

    attachEvents();
    attachObservers();
    syncStageStoryAttrs();

    window.AtlasMap._instance = api;

    dirty = true;
    render(performance.now());
    if (!baseImagePending) markReady();

    if (baseImagePending) {
      loadBaseImage();
      if (!baseImagePending && !ready) markReady();
    }

    requestFrame();

    if (typeof opts.onReady === "function") {
      try { opts.onReady(api); } catch (err) {}
    }
    return api;
  }

  window.AtlasMap = {
    version: "3.0.0-globe",
    init: initMap,
    _instance: null,
    getState: function () {
      return window.AtlasMap._instance ? window.AtlasMap._instance.getState() : null;
    },
    getStoryScreenPoint: function (id) {
      return window.AtlasMap._instance ? window.AtlasMap._instance.getStoryScreenPoint(id) : null;
    }
  };
})();
