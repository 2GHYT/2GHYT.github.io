/* ==========================================================================
   The Moonlit Route — celestial world-map engine
   Classic script. No modules, no runtime fetch, no external libraries.
   Reads window.ATLAS and window.WORLD_ATLAS_DATA (baked in a local JS file)
   and renders a pan/zoom night atlas with five lived-in story countries.
   The stage is clipped to a circle by CSS, so the flat map reads as a small
   world suspended in the sky.
   ========================================================================== */

(function () {
  "use strict";

  var DEG = Math.PI / 180;
  var MAX_LAT = 85.05112878;
  var TAU = Math.PI * 2;

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function prefersReduced() {
    return !!(
      (document.documentElement && document.documentElement.classList.contains("reduce-motion")) ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  function mercX(lon) {
    return lon;
  }

  function mercY(lat) {
    var clamped = clamp(lat, -MAX_LAT, MAX_LAT);
    return (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (clamped * DEG) / 2));
  }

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
      } while (byte >= 0x20);
      lon += bits & 1 ? ~(bits >> 1) : bits >> 1;
      shift = 0;
      bits = 0;
      do {
        byte = encoded.charCodeAt(index++) - 63;
        bits |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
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
          return shape.map(function (ring) {
            return decodeRing(ring, precision);
          });
        })
        .filter(function (shape) {
          return shape.length && shape[0].length > 2;
        });
    }
    return doc.geometry
      .map(function (ring) {
        return decodeRing(ring, precision);
      })
      .filter(function (ring) {
        return ring.length > 1;
      });
  }

  function normalizeGeoJsonGeometry(geometry) {
    if (!geometry || !geometry.coordinates) return [];
    if (geometry.type === "Polygon") return [geometry.coordinates];
    if (geometry.type === "MultiPolygon") return geometry.coordinates;
    return [];
  }

  function geometryBBox(polygons) {
    var minLon = Infinity;
    var minLat = Infinity;
    var maxLon = -Infinity;
    var maxLat = -Infinity;
    polygons.forEach(function (polygon) {
      polygon.forEach(function (ring) {
        ring.forEach(function (pt) {
          if (pt[0] < minLon) minLon = pt[0];
          if (pt[0] > maxLon) maxLon = pt[0];
          if (pt[1] < minLat) minLat = pt[1];
          if (pt[1] > maxLat) maxLat = pt[1];
        });
      });
    });
    return { west: minLon, south: minLat, east: maxLon, north: maxLat };
  }

  function ringArea(ring) {
    var area = 0;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    }
    return Math.abs(area / 2);
  }

  function largestRingCenter(polygons) {
    var best = null;
    var bestArea = -1;
    var bestBox = null;
    polygons.forEach(function (polygon) {
      var ring = polygon[0] || [];
      var a = ringArea(ring);
      if (a > bestArea) {
        bestArea = a;
        best = ring;
        bestBox = geometryBBox([polygon]);
      }
    });
    if (bestBox) {
      return {
        lon: (bestBox.west + bestBox.east) / 2,
        lat: (bestBox.south + bestBox.north) / 2,
        area: bestArea
      };
    }
    return { lon: 0, lat: 0, area: 0 };
  }

  function pointInRing(ring, x, y) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0];
      var yi = ring[i][1];
      var xj = ring[j][0];
      var yj = ring[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  function pointInPolygons(polygons, x, y) {
    var inside = false;
    polygons.forEach(function (polygon) {
      var hit = false;
      polygon.forEach(function (ring) {
        if (pointInPolygonScreen(ring, x, y)) hit = !hit;
      });
      if (hit) inside = !inside;
    });
    return inside;
  }

  function pointInPolygonScreen(ring, x, y) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0];
      var yi = ring[i][1];
      var xj = ring[j][0];
      var yj = ring[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  function roundedRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function initMap(stage, options) {
    if (!stage) throw new Error("AtlasMap: map stage is missing.");
    var opts = options || {};
    var atlas = window.ATLAS || {};
    var data = window.WORLD_ATLAS_DATA || null;
    var meta = atlas.map || {};
    var regions = atlas.regions || {};
    var regionOrder = (atlas.regionOrder || []).filter(function (id) {
      return !!regions[id];
    });

    var canvas = stage.querySelector("[data-map-canvas]");
    if (!canvas) throw new Error("AtlasMap: canvas is missing.");
    var ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("AtlasMap: canvas 2D context is unavailable.");
    var reduce = prefersReduced();
    var reducedQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    if (reducedQuery && reducedQuery.addEventListener) {
      reducedQuery.addEventListener("change", function (event) {
        reduce = event.matches;
      });
    }

    /* ---- data ------------------------------------------------------------ */

    if (!data) {
      throw new Error("World data has not loaded. Check assets/data/world-data.js.");
    }

    var landShapes = decodePortolano(data.land);
    var coastRings = landShapes.reduce(function (all, shape) {
      return all.concat(shape);
    }, []);

    var story = [];
    var storyByIso = {};
    var storyByRegion = {};
    if (data.storyCountries && data.storyCountries.features) {
      data.storyCountries.features.forEach(function (feature) {
        var iso = (feature.properties && (feature.properties.ISO_A3 || feature.properties.iso)) || "";
        var regionId = null;
        regionOrder.forEach(function (id) {
          if (regions[id] && regions[id].iso === iso) regionId = id;
        });
        if (!regionId) return;
        var polygons = normalizeGeoJsonGeometry(feature.geometry);
        if (!polygons.length) return;
        var box = geometryBBox(polygons);
        var center = largestRingCenter(polygons);
        var item = {
          iso: iso,
          regionId: regionId,
          name: (feature.properties && feature.properties.NAME) || regions[regionId].country,
          polygons: polygons,
          bbox: box,
          center: center
        };
        story.push(item);
        storyByIso[iso] = item;
        storyByRegion[regionId] = item;
      });
    }

    var passiveCountries = [];
    if (data.countries && data.countries.features) {
      data.countries.features.forEach(function (feature) {
        var iso = (feature.properties && (feature.properties.ISO_A3 || feature.properties.iso)) || "";
        if (iso && storyByIso[iso]) return;
        var polygons = normalizeGeoJsonGeometry(feature.geometry);
        if (!polygons.length) return;
        passiveCountries.push({
          iso: iso,
          name: (feature.properties && (feature.properties.NAME || feature.properties.name)) || "",
          polygons: polygons,
          bbox: geometryBBox(polygons),
          center: largestRingCenter(polygons)
        });
      });
    }

    var labelsData = data.labels || {};
    var oceanLabels = (labelsData.oceans || []).slice();
    var regionLabels = (labelsData.regions || []).slice();
    var countryLabels = (labelsData.countries || []).slice();

    var DEFAULT_OCEANS = [
      { name: "Atlantic Ocean", lon: -35, lat: 24 },
      { name: "Indian Ocean", lon: 76, lat: -16 },
      { name: "Pacific Ocean", lon: -150, lat: 8 },
      { name: "Southern Ocean", lon: 24, lat: -58 },
      { name: "Arctic Ocean", lon: 10, lat: 79 }
    ];
    if (!oceanLabels.length) oceanLabels = DEFAULT_OCEANS;

    /* ---- camera ---------------------------------------------------------- */

    var cssW = 1;
    var cssH = 1;
    var dpr = 1;
    var cam = { x: 0, y: 0, scale: 1 };
    var routeFitScale = 1;
    var minScale = 0.5;
    var maxScale = 20;
    var layers = {
      routes: meta.initialLayers ? meta.initialLayers.routes !== false : true,
      labels: meta.initialLayers ? meta.initialLayers.labels !== false : true,
      borders: !!passiveCountries.length
    };
    var activeId = null;
    var hoverId = null;
    var hoverPoint = null;
    var dragging = false;
    var pointers = new Map();
    var drag = null;
    var pinch = null;
    var inertiaFrame = 0;
    var fly = null;
    var destroyed = false;
    var interacted = false;
    var renderCount = 0;

    function viewport() {
      return { w: cssW, h: cssH };
    }

    function worldBounds() {
      var wb = meta.worldBounds || { west: -180, east: 180, south: -60, north: 84 };
      return {
        xMin: mercX(wb.west),
        xMax: mercX(wb.east),
        yMin: mercY(wb.south),
        yMax: mercY(wb.north)
      };
    }

    function project(lon, lat) {
      return {
        x: (mercX(lon) - cam.x) * cam.scale + cssW / 2,
        y: cssH / 2 - (mercY(lat) - cam.y) * cam.scale
      };
    }

    function unproject(sx, sy) {
      return {
        x: cam.x + (sx - cssW / 2) / cam.scale,
        y: cam.y + (cssH / 2 - sy) / cam.scale
      };
    }

    function clampCamera() {
      cam.scale = clamp(cam.scale, minScale, maxScale);
      var wb = worldBounds();
      var halfW = cssW / (2 * cam.scale);
      var halfH = cssH / (2 * cam.scale);
      if (wb.xMax - wb.xMin <= halfW * 2) cam.x = (wb.xMin + wb.xMax) / 2;
      else cam.x = clamp(cam.x, wb.xMin + halfW, wb.xMax - halfW);
      if (wb.yMax - wb.yMin <= halfH * 2) cam.y = (wb.yMin + wb.yMax) / 2;
      else cam.y = clamp(cam.y, wb.yMin + halfH, wb.yMax - halfH);
    }

    function insetsForFit() {
      if (typeof opts.fitInsets === "function") return opts.fitInsets(cssW, cssH);
      var wide = cssW >= 900;
      return {
        left: wide ? Math.min(390, cssW * 0.33) + 26 : 18,
        right: wide ? 26 : 18,
        top: wide ? 22 : 16,
        bottom: wide ? 86 : 104
      };
    }

    function cameraForBounds(bounds, insets) {
      var x0 = mercX(bounds.west);
      var x1 = mercX(bounds.east);
      var y0 = mercY(bounds.south);
      var y1 = mercY(bounds.north);
      var bw = Math.max(0.0001, x1 - x0);
      var bh = Math.max(0.0001, y1 - y0);
      var availW = Math.max(80, cssW - insets.left - insets.right);
      var availH = Math.max(80, cssH - insets.top - insets.bottom);
      var scale = Math.min(availW / bw, availH / bh);
      var desiredX = insets.left + availW / 2;
      var desiredY = insets.top + availH / 2;
      var centerX = (x0 + x1) / 2;
      var centerY = (y0 + y1) / 2;
      return {
        scale: scale,
        x: centerX - (desiredX - cssW / 2) / scale,
        y: centerY - (cssH / 2 - desiredY) / scale
      };
    }

    function measure() {
      var rect = stage.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var pw = Math.round(cssW * dpr);
      var ph = Math.round(cssH * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      canvas.style.width = cssW + "px";
      canvas.style.height = cssH + "px";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = true;
    }

    function computeRouteFit() {
      var bounds = meta.initialBounds || { west: -12, east: 84, south: -8, north: 58 };
      var insets = insetsForFit();
      var fit = cameraForBounds(bounds, insets);
      routeFitScale = fit.scale;
      minScale = Math.max(0.2, routeFitScale * 0.48);
      maxScale = Math.max(routeFitScale * 4, routeFitScale * 12);
      return fit;
    }

    function initialCamera() {
      var fit = computeRouteFit();
      cam.scale = fit.scale;
      cam.x = fit.x;
      cam.y = fit.y;
      clampCamera();
      return { x: cam.x, y: cam.y, scale: cam.scale };
    }

    function redraw() {
      if (destroyed) return;
      render();
      if (opts.onCamera) opts.onCamera(getState());
    }

    function getState() {
      return {
        cx: cam.x,
        cy: cam.y,
        scale: cam.scale,
        zoom: routeFitScale ? cam.scale / routeFitScale : 1,
        activeId: activeId,
        hoveredId: hoverId,
        layers: { routes: layers.routes, labels: layers.labels, borders: layers.borders },
        width: cssW,
        height: cssH
      };
    }

    /* ---- animation ------------------------------------------------------- */

    function cancelFly() {
      if (fly) {
        var current = fly;
        fly = null;
        if (current.raf) cancelAnimationFrame(current.raf);
        current.resolve(false);
      }
    }

    function cancelInertia() {
      if (inertiaFrame) cancelAnimationFrame(inertiaFrame);
      inertiaFrame = 0;
    }

    function flyTo(target, duration) {
      cancelFly();
      cancelInertia();
      var ms = reduce ? 0 : duration == null ? 650 : duration;
      var start = { x: cam.x, y: cam.y, scale: cam.scale };
      var end = { x: target.x, y: target.y, scale: target.scale };
      if (!ms) {
        cam.x = end.x;
        cam.y = end.y;
        cam.scale = end.scale;
        clampCamera();
        redraw();
        return Promise.resolve(true);
      }
      return new Promise(function (resolve) {
        var animation = {
          started: performance.now(),
          raf: 0,
          resolve: resolve,
          cancelled: false
        };
        fly = animation;
        var step = function (now) {
          if (!fly || fly !== animation || animation.cancelled) return;
          var t = clamp((now - animation.started) / ms, 0, 1);
          var e = easeInOutCubic(t);
          cam.x = start.x + (end.x - start.x) * e;
          cam.y = start.y + (end.y - start.y) * e;
          cam.scale = start.scale + (end.scale - start.scale) * e;
          clampCamera();
          render();
          if (opts.onCamera) opts.onCamera(getState());
          if (t < 1) {
            animation.raf = requestAnimationFrame(step);
          } else {
            fly = null;
            animation.resolve(true);
          }
        };
        animation.raf = requestAnimationFrame(step);
      });
    }

    function animateTo(target, duration) {
      return flyTo(target, duration == null ? 220 : duration);
    }

    function stopMapMotion() {
      cancelFly();
      cancelInertia();
    }

    /* ---- hit testing ----------------------------------------------------- */

    function projectedStory(feature) {
      return feature.polygons.map(function (polygon) {
        return polygon.map(function (ring) {
          return ring.map(function (pt) {
            var p = project(pt[0], pt[1]);
            return [p.x, p.y];
          });
        });
      });
    }

    function pinScreen(regionId) {
      var region = regions[regionId];
      if (!region || !region.pin) return null;
      return project(region.pin.lon, region.pin.lat);
    }

    function hitStory(sx, sy) {
      for (var i = 0; i < regionOrder.length; i += 1) {
        var id = regionOrder[i];
        var pin = pinScreen(id);
        if (pin) {
          var dx = sx - pin.x;
          var dy = sy - pin.y;
          if (dx * dx + dy * dy <= 21 * 21) return id;
        }
      }
      for (var j = story.length - 1; j >= 0; j -= 1) {
        var feature = story[j];
        var screenPolys = projectedStory(feature);
        if (pointInPolygons(screenPolys, sx, sy)) return feature.regionId;
      }
      return null;
    }

    function hitStoryAtClient(clientX, clientY) {
      var rect = stage.getBoundingClientRect();
      return hitStory(clientX - rect.left, clientY - rect.top);
    }

    function getStoryScreenPoint(id) {
      var pin = pinScreen(id);
      if (pin) return { x: pin.x, y: pin.y };
      var feature = storyByRegion[id];
      if (!feature) return null;
      var p = project(feature.center.lon, feature.center.lat);
      return { x: p.x, y: p.y };
    }

    /* ---- drawing --------------------------------------------------------- */

    function drawOcean() {
      // Midnight ocean: a deep radial wash, two slow nebula blooms and a
      // fixed field of tiny stars. Everything is painted once per redraw on
      // the same canvas — no extra layer, no per-frame work.
      var g = ctx.createRadialGradient(cssW * 0.36, cssH * 0.3, 0, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.72);
      g.addColorStop(0, "#173c68");
      g.addColorStop(0.34, "#0d2749");
      g.addColorStop(0.68, "#07152f");
      g.addColorStop(1, "#020611");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cssW, cssH);

      var washes = [
        { x: 0.22, y: 0.28, r: 0.5, c: "58, 102, 198", a: 0.16 },
        { x: 0.8, y: 0.7, r: 0.52, c: "32, 128, 152", a: 0.13 },
        { x: 0.62, y: 0.14, r: 0.36, c: "150, 96, 174", a: 0.08 }
      ];
      washes.forEach(function (w) {
        var wx = cssW * w.x;
        var wy = cssH * w.y;
        var wr = Math.max(cssW, cssH) * w.r;
        var wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
        wg.addColorStop(0, "rgba(" + w.c + ", " + w.a + ")");
        wg.addColorStop(1, "rgba(" + w.c + ", 0)");
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, cssW, cssH);
      });

      // Fixed, seeded star field — no Math.random, so every redraw and every
      // focus flight looks identical and frame-stable.
      ctx.save();
      var seed = 2917;
      function rnd() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      var count = cssW < 560 ? 46 : 86;
      for (var i = 0; i < count; i += 1) {
        var sx = rnd() * cssW;
        var sy = rnd() * cssH;
        var sr = 0.45 + rnd() * 1.35;
        var sa = 0.1 + rnd() * 0.58;
        ctx.fillStyle = "rgba(208, 225, 255, " + sa.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, TAU);
        ctx.fill();
        if (sr > 1.55) {
          ctx.strokeStyle = "rgba(208, 225, 255, " + (sa * 0.42).toFixed(2) + ")";
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(sx - 4.5, sy);
          ctx.lineTo(sx + 4.5, sy);
          ctx.moveTo(sx, sy - 4.5);
          ctx.lineTo(sx, sy + 4.5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function drawGraticule() {
      var wb = meta.worldBounds || { west: -180, east: 180, south: -60, north: 84 };
      var step = 20;
      var startLon = Math.max(-180, Math.floor((unproject(0, 0).x - 20) / step) * step);
      var endLon = Math.min(180, Math.ceil((unproject(cssW, 0).x + 20) / step) * step);
      var topY = unproject(0, 0).y;
      var botY = unproject(0, cssH).y;
      var startLat = Math.max(wb.south, Math.floor((botY - 20) / step) * step);
      var endLat = Math.min(wb.north, Math.ceil((topY + 20) / step) * step);

      ctx.save();
      ctx.lineWidth = 1;
      for (var lon = startLon; lon <= endLon; lon += step) {
        var top = project(lon, wb.north);
        var bot = project(lon, wb.south);
        ctx.strokeStyle = lon === 0 ? "rgba(174, 202, 255, 0.20)" : "rgba(156, 188, 244, 0.065)";
        ctx.beginPath();
        ctx.moveTo(top.x, Math.max(-10, top.y));
        ctx.lineTo(bot.x, Math.min(cssH + 10, bot.y));
        ctx.stroke();
      }
      for (var lat = startLat; lat <= endLat; lat += step) {
        var left = project(wb.west, lat);
        var right = project(wb.east, lat);
        ctx.strokeStyle = lat === 0 ? "rgba(174, 202, 255, 0.18)" : "rgba(156, 188, 244, 0.065)";
        ctx.beginPath();
        ctx.moveTo(Math.max(-10, left.x), left.y);
        ctx.lineTo(Math.min(cssW + 10, right.x), right.y);
        ctx.stroke();
      }

      // Sparse degree labels, kept tiny and near the edges.
      if (layers.labels) {
        ctx.font = '500 9px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillStyle = "rgba(174, 198, 238, 0.42)";
        ctx.textBaseline = "top";
        for (var gLon = Math.ceil(startLon / 40) * 40; gLon <= endLon; gLon += 40) {
          var gp = project(gLon, wb.north);
          if (gp.x > 36 && gp.x < cssW - 36) {
            var label = gLon === 0 ? "0°" : Math.abs(gLon) + "°" + (gLon > 0 ? "E" : "W");
            ctx.textAlign = "center";
            ctx.fillText(label, gp.x, 8);
          }
        }
        ctx.textAlign = "left";
        for (var gLat = Math.ceil(startLat / 40) * 40; gLat <= endLat; gLat += 40) {
          var lp = project(wb.west, gLat);
          if (lp.y > 34 && lp.y < cssH - 34) {
            var latLabel = gLat === 0 ? "0°" : Math.abs(gLat) + "°" + (gLat > 0 ? "N" : "S");
            ctx.fillText(latLabel, 9, lp.y - 8);
          }
        }
      }
      ctx.restore();
    }

    function landPath() {
      ctx.beginPath();
      landShapes.forEach(function (shape) {
        shape.forEach(function (ring) {
          ring.forEach(function (pt, index) {
            var p = project(pt[0], pt[1]);
            if (index === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.closePath();
        });
      });
    }

    function drawLand() {
      ctx.save();
      // Continental shelf glow, then fill.
      ctx.shadowColor = "rgba(88, 162, 232, 0.38)";
      ctx.shadowBlur = clamp(22 * (cam.scale / Math.max(1, routeFitScale)), 10, 34);
      ctx.fillStyle = "#17324a";
      landPath();
      ctx.fill("evenodd");
      ctx.restore();

      ctx.save();
      var fill = ctx.createLinearGradient(0, 0, 0, cssH);
      fill.addColorStop(0, "#234d66");
      fill.addColorStop(1, "#102b44");
      ctx.fillStyle = fill;
      landPath();
      ctx.fill("evenodd");

      // Coastline: all rings of the Natural Earth land layer.
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(236, 211, 165, 0.58)";
      ctx.lineWidth = clamp(1.05 * (cam.scale / Math.max(1, routeFitScale) * 0.6 + 0.55), 0.7, 1.7);
      coastRings.forEach(function (ring) {
        ctx.beginPath();
        ring.forEach(function (pt, index) {
          var p = project(pt[0], pt[1]);
          if (index === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      });
      ctx.restore();
    }

    function drawPassiveBorders() {
      if (!passiveCountries.length || !layers.borders) return;
      var zoom = routeFitScale ? cam.scale / routeFitScale : 1;
      var alpha = clamp(0.36 - Math.max(0, zoom - 1.6) * 0.1, 0.09, 0.36);
      ctx.save();
      ctx.strokeStyle = "rgba(181, 206, 241, " + alpha + ")";
      ctx.lineWidth = 0.72;
      ctx.lineJoin = "round";
      passiveCountries.forEach(function (country) {
        country.polygons.forEach(function (polygon) {
          polygon.forEach(function (ring) {
            ctx.beginPath();
            var started = false;
            ring.forEach(function (pt) {
              var p = project(pt[0], pt[1]);
              if (p.x < -300 || p.x > cssW + 300 || p.y < -300 || p.y > cssH + 300) return;
              if (!started) {
                ctx.moveTo(p.x, p.y);
                started = true;
              } else ctx.lineTo(p.x, p.y);
            });
            if (started) ctx.stroke();
          });
        });
      });
      ctx.restore();
    }

    function drawStoryCountry(feature, state) {
      var region = regions[feature.regionId];
      if (!region) return;
      var accent = region.mapAccent || region.accent || "#E88A5E";
      var isHover = hoverId === feature.regionId;
      var isActive = activeId === feature.regionId;
      var lift = isActive ? 0.92 : isHover ? 0.76 : 0.58;

      ctx.save();
      ctx.beginPath();
      feature.polygons.forEach(function (polygon) {
        polygon.forEach(function (ring) {
          ring.forEach(function (pt, index) {
            var p = project(pt[0], pt[1]);
            if (index === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.closePath();
        });
      });
      if (isActive || isHover) {
        ctx.shadowColor = hexToRgba(accent, 0.72);
        ctx.shadowBlur = isActive ? 28 : 18;
        ctx.shadowOffsetY = 0;
      }
      ctx.fillStyle = hexToRgba(accent, lift);
      ctx.fill("evenodd");
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(255, 249, 231, 0.92)";
      ctx.lineWidth = isActive || isHover ? 4.2 : 3;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 249, 231, 0.9)";
      ctx.lineWidth = isActive ? 2.4 : isHover ? 2 : 1.55;
      ctx.stroke();
      ctx.restore();
    }

    function drawRouteArcs() {
      if (!layers.routes || regionOrder.length < 2) return;
      var zoom = routeFitScale ? cam.scale / routeFitScale : 1;
      ctx.save();
      ctx.lineCap = "round";
      for (var i = 0; i < regionOrder.length - 1; i += 1) {
        var a = regionOrder[i];
        var b = regionOrder[i + 1];
        var pa = pinScreen(a);
        var pb = pinScreen(b);
        if (!pa || !pb) continue;
        var midX = (pa.x + pb.x) / 2;
        var midY = (pa.y + pb.y) / 2;
        var dx = pb.x - pa.x;
        var dy = pb.y - pa.y;
        var len = Math.max(1, Math.hypot(dx, dy));
        var curve = Math.min(130, len * 0.18 + 22);
        var ctrlX = midX - (dy / len) * curve;
        var ctrlY = midY + (dx / len) * curve;
        // Slight bias so the arc bows north (up on screen) for this route.
        ctrlY -= Math.min(70, len * 0.12);
        var glowAlpha = activeId === a || activeId === b || hoverId === a || hoverId === b ? 0.72 : 0.36;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, pb.x, pb.y);
        ctx.setLineDash([7 * clamp(zoom, 0.8, 1.4), 7 * clamp(zoom, 0.8, 1.4)]);
        ctx.strokeStyle = "rgba(245, 211, 150, " + glowAlpha + ")";
        ctx.lineWidth = activeId === a || activeId === b || hoverId === a || hoverId === b ? 2.2 : 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
        // Endpoint highlight dot at the curve's half-way point.
        var t = 0.5;
        var qx = (1 - t) * (1 - t) * pa.x + 2 * (1 - t) * t * ctrlX + t * t * pb.x;
        var qy = (1 - t) * (1 - t) * pa.y + 2 * (1 - t) * t * ctrlY + t * t * pb.y;
        ctx.beginPath();
        ctx.arc(qx, qy, 2.3, 0, TAU);
        ctx.fillStyle = "rgba(255, 242, 209, 0.95)";
        ctx.fill();
      }
      ctx.restore();
    }

    function drawPin(id) {
      var region = regions[id];
      var pin = pinScreen(id);
      if (!region || !pin) return;
      var isActive = activeId === id;
      var isHover = hoverId === id;
      var accent = region.mapAccent || region.accent || "#E88A5E";
      var base = isActive ? 10 : isHover ? 9.4 : 8.2;
      var scale = clamp(cam.scale / Math.max(1, routeFitScale), 0.78, 1.15);
      var r = base * scale;
      ctx.save();
      if (isActive || isHover) {
        var halo = ctx.createRadialGradient(pin.x, pin.y, 0, pin.x, pin.y, r * 3.8);
        halo.addColorStop(0, hexToRgba(accent, 0.36));
        halo.addColorStop(1, hexToRgba(accent, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pin.x, pin.y, r * 3.8, 0, TAU);
        ctx.fill();
      }
      ctx.shadowColor = hexToRgba(accent, 0.65);
      ctx.shadowBlur = isActive || isHover ? 22 : 13;
      ctx.shadowOffsetY = 0;
      ctx.beginPath();
      ctx.arc(pin.x, pin.y, r, 0, TAU);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#fdf6e7";
      ctx.stroke();
      ctx.fillStyle = "#0a1526";
      ctx.font = '500 ' + Math.round(9.5 * scale) + 'px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(region.number || "", pin.x, pin.y + 0.5);
      ctx.restore();
    }

    function drawStoryLabel(id, placed, force) {
      var region = regions[id];
      var feature = storyByRegion[id];
      if (!region) return;
      var anchor = pinScreen(id);
      if (!anchor) return;
      if (!force && (anchor.x < -40 || anchor.x > cssW + 40 || anchor.y < -40 || anchor.y > cssH + 40)) return;
      var isActive = activeId === id;
      var isHover = hoverId === id;
      var fontPx = clamp((isActive ? 17 : 15) * (cam.scale / Math.max(1, routeFitScale) * 0.4 + 0.7), 13, 18);
      if (cssW < 480) fontPx = Math.max(12, fontPx - 1.5);
      var text = region.mapLabel || region.label;
      ctx.save();
      ctx.font = 'italic 500 ' + Math.round(fontPx) + 'px "Newsreader", Georgia, "Times New Roman", serif';
      var tw = ctx.measureText(text).width;
      var off = ((cssW < 480 && region.labelOffsetSmall) ? region.labelOffsetSmall : region.labelOffset) || {};
      var offset = off.dx != null ? off.dx : 15;
      var tx = anchor.x + offset;
      var align = off.align || "left";
      if (align === "left" && tx + tw > cssW - 18) {
        tx = anchor.x - 15;
        align = "right";
      } else if (align === "right" && tx - tw < 18) {
        tx = anchor.x + 15;
        align = "left";
      }
      var ty = anchor.y + (off.dy != null ? off.dy : -13);
      if (ty < 28) ty = anchor.y + 25;
      var padX = 6;
      var padY = 4;
      var boxX = align === "left" ? tx - padX : tx - tw - padX;
      var boxY = ty - fontPx * 0.62 - padY;
      var boxW = tw + padX * 2;
      var boxH = fontPx * 1.24 + padY * 2;
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = isActive || isHover ? "rgba(8, 16, 32, 0.98)" : "rgba(6, 12, 26, 0.9)";
      roundedRect(ctx, boxX, boxY, boxW, boxH, 4);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.strokeStyle = hexToRgba(region.mapAccent || region.accent || "#E88A5E", isActive || isHover ? 0.86 : 0.42);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#f6eedf";
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillText(text, tx, ty);
      ctx.restore();
      placed.push({ x: boxX, y: boxY, w: boxW, h: boxH });
    }

    function drawOceanLabel(label, placed) {
      if (!label.name) return;
      var p = project(label.lon, label.lat);
      if (!p || p.x < 20 || p.x > cssW - 20 || p.y < 26 || p.y > cssH - 80) return;
      var size = clamp(11 * (cam.scale / Math.max(1, routeFitScale) * 0.35 + 0.8), 9.5, 13);
      ctx.save();
      ctx.font = '600 ' + Math.round(size) + 'px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var text = label.name.toUpperCase();
      ctx.fillStyle = "rgba(180, 204, 245, 0.4)";
      ctx.fillText(text, p.x, p.y);
      ctx.restore();
      var w = ctx.measureText ? 160 : 120;
      placed.push({ x: p.x - w / 2, y: p.y - 8, w: w, h: 16 });
    }

    function drawRegionLabel(label, placed) {
      var p = project(label.lon, label.lat);
      if (!p || p.x < 30 || p.x > cssW - 30 || p.y < 30 || p.y > cssH - 80) return;
      var zoom = routeFitScale ? cam.scale / routeFitScale : 1;
      var alpha = clamp((zoom - 0.65) * 0.8, 0.26, 0.55);
      ctx.save();
      ctx.font = '500 12px "Newsreader", Georgia, "Times New Roman", serif';
      ctx.fillStyle = "rgba(170, 196, 238, " + (alpha * 0.7) + ")";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label.name, p.x, p.y);
      ctx.restore();
      placed.push({ x: p.x - 80, y: p.y - 8, w: 160, h: 16 });
    }

    function drawCountryLabel(label, placed) {
      if (!layers.labels) return;
      var zoom = routeFitScale ? cam.scale / routeFitScale : 1;
      var threshold = label.minZoom != null ? label.minZoom : 1.5;
      var alpha = clamp((zoom - threshold) / 0.8, 0, 1);
      if (alpha <= 0.02) return;
      var p = project(label.lon, label.lat);
      if (!p || p.x < 26 || p.x > cssW - 26 || p.y < 26 || p.y > cssH - 76) return;
      var feature = null;
      for (var i = 0; i < story.length; i += 1) {
        if (story[i].regionId === label.regionId) feature = story[i];
      }
      if (feature && feature.bbox) {
        var a = project(feature.bbox.west, feature.bbox.north);
        var b = project(feature.bbox.east, feature.bbox.south);
        if (p.x > a.x - 12 && p.x < b.x + 12 && p.y > a.y - 12 && p.y < b.y + 12) return;
      }
      var fontPx = clamp(10.5 + (zoom - 1.5) * 1.1, 10, 13);
      ctx.save();
      ctx.font = '600 ' + Math.round(fontPx) + 'px "Source Sans 3", "Segoe UI", system-ui, sans-serif';
      var text = label.name;
      var tw = ctx.measureText(text).width;
      var box = { x: p.x - tw / 2 - 4, y: p.y - 8, w: tw + 8, h: 16 };
      if (placed.some(function (r) {
        return !(box.x + box.w < r.x || box.x > r.x + r.w || box.y + box.h < r.y || box.y > r.y + r.h);
      })) return;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(2, 7, 18, 0.92)";
      ctx.shadowBlur = 5;
      ctx.fillStyle = "rgba(206, 220, 243, " + (0.62 * alpha) + ")";
      ctx.fillText(text, p.x, p.y);
      ctx.restore();
      placed.push(box);
    }

    function drawLabels() {
      if (!layers.labels) return;
      var placed = [];
      // Ocean labels first, then story labels, then passive country labels.
      oceanLabels.forEach(function (label) {
        drawOceanLabel(label, placed);
      });
      regionLabels.forEach(function (label) {
        drawRegionLabel(label, placed);
      });
      // Reserve marker areas.
      regionOrder.forEach(function (id) {
        var pin = pinScreen(id);
        if (!pin) return;
        var anchor = { x: pin.x, y: pin.y };
        placed.push({ x: anchor.x - 30, y: anchor.y - 20, w: 150, h: 48 });
      });
      var countryLabelsPlaced = [];
      countryLabels.forEach(function (label) {
        drawCountryLabel(label, placed.concat(countryLabelsPlaced));
        var p = project(label.lon, label.lat);
        if (p) {
          countryLabelsPlaced.push({
            x: p.x - 58,
            y: p.y - 12,
            w: 116,
            h: 24
          });
        }
      });
      regionOrder.forEach(function (id) {
        drawStoryLabel(id, placed, false);
      });
    }

    function drawVignette() {
      var g = ctx.createRadialGradient(cssW * 0.5, cssH * 0.48, Math.min(cssW, cssH) * 0.42, cssW * 0.5, cssH * 0.48, Math.max(cssW, cssH) * 0.82);
      g.addColorStop(0, "rgba(2, 6, 14, 0)");
      g.addColorStop(0.72, "rgba(2, 6, 14, 0.1)");
      g.addColorStop(1, "rgba(2, 6, 14, 0.62)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    function render() {
      if (destroyed) return;
      renderCount += 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      drawOcean();
      drawGraticule();
      drawLand();
      drawPassiveBorders();
      drawRouteArcs();
      story.forEach(function (feature) {
        drawStoryCountry(feature, {
          hover: hoverId === feature.regionId,
          active: activeId === feature.regionId
        });
      });
      regionOrder.forEach(drawPin);
      drawLabels();
      drawVignette();
    }

    function hexToRgba(hex, alpha) {
      var value = String(hex || "#B3472A").replace("#", "");
      if (value.length === 3) {
        value = value
          .split("")
          .map(function (c) {
            return c + c;
          })
          .join("");
      }
      var num = parseInt(value, 16);
      if (Number.isNaN(num)) return "rgba(179, 71, 42, " + alpha + ")";
      var r = (num >> 16) & 255;
      var g = (num >> 8) & 255;
      var b = num & 255;
      return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
    }

    /* ---- pointer / wheel / keyboard ------------------------------------- */

    function localPoint(event) {
      var rect = stage.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function setHover(id, point) {
      if (hoverId === id) {
        if (point) {
          hoverPoint = { x: point.x, y: point.y, clientX: point.clientX, clientY: point.clientY };
          if (opts.onHover) {
            opts.onHover(id, {
              x: point.x,
              y: point.y,
              clientX: point.clientX,
              clientY: point.clientY
            });
          }
        }
        return;
      }
      hoverId = id;
      hoverPoint = point ? { x: point.x, y: point.y, clientX: point.clientX, clientY: point.clientY } : null;
      stage.classList.toggle("is-over-story", !!id);
      if (opts.onHover) {
        opts.onHover(
          id,
          point
            ? {
                x: point.x,
                y: point.y,
                clientX: point.clientX,
                clientY: point.clientY
              }
            : null
        );
      }
      render();
    }

    function zoomAt(sx, sy, nextScale) {
      var before = unproject(sx, sy);
      var next = clamp(nextScale, minScale, maxScale);
      var ratio = next / cam.scale;
      cam.scale = next;
      cam.x = before.x - (sx - cssW / 2) / cam.scale;
      cam.y = before.y - (cssH / 2 - sy) / cam.scale;
      void ratio;
      clampCamera();
      redraw();
    }

    function zoomBy(factor) {
      stopMapMotion();
      interacted = true;
      var next = clamp(cam.scale * factor, minScale, maxScale);
      if (reduce) {
        zoomAt(cssW / 2, cssH / 2, next);
        return;
      }
      var center = unproject(cssW / 2, cssH / 2);
      var targetScale = next;
      var target = {
        scale: targetScale,
        x: center.x - (cssW / 2 - cssW / 2) / targetScale,
        y: center.y - (cssH / 2 - cssH / 2) / targetScale
      };
      // Zoom about the viewport centre simply keeps the centre in place.
      target.x = cam.x;
      target.y = cam.y;
      animateTo(target, 180);
    }

    function resetView() {
      stopMapMotion();
      interacted = true;
      var fit = computeRouteFit();
      clampCamera();
      var target = { x: fit.x, y: fit.y, scale: fit.scale };
      if (opts.onReset) opts.onReset();
      return flyTo(target, reduce ? 0 : 550);
    }

    function focusRegion(id, force) {
      var feature = storyByRegion[id];
      if (!feature) return Promise.resolve(false);
      stopMapMotion();
      interacted = true;
      var insets = {
        left: cssW >= 900 ? 120 : 34,
        right: cssW >= 900 ? 120 : 34,
        top: cssW >= 900 ? 90 : 80,
        bottom: cssW >= 900 ? 120 : 150
      };
      var pad = 1.8;
      var bounds = {
        west: feature.bbox.west,
        east: feature.bbox.east,
        south: feature.bbox.south,
        north: feature.bbox.north
      };
      var fit = cameraForBounds(bounds, insets);
      // Clamp the fit scale first, then re-centre the country at that scale so
      // small countries (Burundi) stay centred when they hit the zoom ceiling.
      var targetScale = clamp(fit.scale, minScale, maxScale);
      var availW = Math.max(80, cssW - insets.left - insets.right);
      var availH = Math.max(80, cssH - insets.top - insets.bottom);
      var desiredX = insets.left + availW / 2;
      var desiredY = insets.top + availH / 2;
      var centerX = (mercX(bounds.west) + mercX(bounds.east)) / 2;
      var centerY = (mercY(bounds.south) + mercY(bounds.north)) / 2;
      var target = {
        scale: targetScale,
        x: centerX - (desiredX - cssW / 2) / targetScale,
        y: centerY - (cssH / 2 - desiredY) / targetScale
      };
      void force;
      void pad;
      return flyTo(target, reduce ? 0 : 650);
    }

    function onPointerDown(event) {
      if (event.button !== undefined && event.button !== 0) return;
      if (event.target && event.target.closest && event.target.closest("a, button, input, select, textarea")) return;
      if (fly) {
        cancelFly();
      }
      stopMapMotion();
      try {
        stage.setPointerCapture(event.pointerId);
      } catch (e) {
        /* pointer capture can fail on older browsers */
      }
      pointers.set(event.pointerId, {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        pointerType: event.pointerType
      });
      interacted = true;
      dragging = true;
      stage.classList.add("is-dragging");
      setHover(null, null);
      if (pointers.size === 1) {
        drag = {
          id: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          lastX: event.clientX,
          lastY: event.clientY,
          lastT: performance.now(),
          moved: false,
          vx: 0,
          vy: 0,
          pointerType: event.pointerType
        };
        pinch = null;
      } else if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        pinch = {
          dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1,
          midX: (pts[0].x + pts[1].x) / 2,
          midY: (pts[0].y + pts[1].y) / 2
        };
        drag = null;
      }
    }

    function onPointerMove(event) {
      var tracked = pointers.get(event.pointerId);
      if (tracked) {
        tracked.x = event.clientX;
        tracked.y = event.clientY;
      }
      if (pointers.size === 2 && pinch) {
        var pts = Array.from(pointers.values());
        var dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        var mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        var rect = stage.getBoundingClientRect();
        var sx = mid.x - rect.left;
        var sy = mid.y - rect.top;
        var p0 = localPointFromClientValue(pinch.midX, pinch.midY);
        var p1 = { x: sx, y: sy };
        cam.x -= (p1.x - p0.x) / cam.scale;
        cam.y += (p1.y - p0.y) / cam.scale;
        var nextScale = cam.scale * (dist / pinch.dist);
        var anchorBefore = unproject(p1.x, p1.y);
        cam.scale = clamp(nextScale, minScale, maxScale);
        cam.x = anchorBefore.x - (p1.x - cssW / 2) / cam.scale;
        cam.y = anchorBefore.y - (cssH / 2 - p1.y) / cam.scale;
        clampCamera();
        pinch.dist = dist;
        pinch.midX = mid.x;
        pinch.midY = mid.y;
        dragging = true;
        redraw();
        event.preventDefault();
        return;
      }
      if (drag && pointers.size === 1 && drag.id === event.pointerId) {
        var now = performance.now();
        var dx = event.clientX - drag.lastX;
        var dy = event.clientY - drag.lastY;
        var distMoved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
        if (distMoved > 5) drag.moved = true;
        if (drag.moved) {
          cam.x -= dx / cam.scale;
          cam.y += dy / cam.scale;
          clampCamera();
          var dt = Math.max(1, now - drag.lastT);
          drag.vx = dx / dt;
          drag.vy = dy / dt;
          hoverId = null;
          redraw();
          event.preventDefault();
        }
        drag.lastX = event.clientX;
        drag.lastY = event.clientY;
        drag.lastT = now;
        return;
      }
      if (event.pointerType === "touch") return;
      if (pointers.size === 0 && !dragging) {
        var rect2 = stage.getBoundingClientRect();
        var id = hitStory(event.clientX - rect2.left, event.clientY - rect2.top);
        setHover(id, {
          x: event.clientX - rect2.left,
          y: event.clientY - rect2.top,
          clientX: event.clientX,
          clientY: event.clientY
        });
      }
    }

    function localPointFromClientValue(clientX, clientY) {
      var rect = stage.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    }

    function endPointer(event) {
      if (!pointers.has(event.pointerId)) return;
      var wasDrag = drag;
      pointers.delete(event.pointerId);
      try {
        stage.releasePointerCapture(event.pointerId);
      } catch (e) {
        /* no-op */
      }
      if (pointers.size === 1) {
        pinch = null;
        var remaining = Array.from(pointers.values())[0];
        drag = {
          id: remaining.id,
          startX: remaining.x,
          startY: remaining.y,
          lastX: remaining.x,
          lastY: remaining.y,
          lastT: performance.now(),
          moved: true,
          vx: 0,
          vy: 0,
          pointerType: remaining.pointerType
        };
        return;
      }
      if (pointers.size > 1) return;
      pinch = null;
      drag = null;
      dragging = false;
      stage.classList.remove("is-dragging");
      if (!wasDrag) return;
      if (!wasDrag.moved && event.type === "pointerup") {
        var id = hitStoryAtClient(event.clientX, event.clientY);
        setHover(id, {
          x: event.clientX - stage.getBoundingClientRect().left,
          y: event.clientY - stage.getBoundingClientRect().top,
          clientX: event.clientX,
          clientY: event.clientY
        });
        if (id && opts.onCountryClick) opts.onCountryClick(id);
        return;
      }
      if (
        event.type === "pointerup" &&
        !reduce &&
        performance.now() - wasDrag.lastT < 100 &&
        (Math.abs(wasDrag.vx) > 0.15 || Math.abs(wasDrag.vy) > 0.15)
      ) {
        startInertia(wasDrag.vx, wasDrag.vy);
      }
    }

    function startInertia(vx, vy) {
      cancelInertia();
      var last = performance.now();
      var step = function (now) {
        var dt = Math.min(40, Math.max(1, now - last));
        last = now;
        cam.x -= (vx * dt) / cam.scale;
        cam.y += (vy * dt) / cam.scale;
        clampCamera();
        redraw();
        vx *= Math.pow(0.94, dt / 16);
        vy *= Math.pow(0.94, dt / 16);
        if (Math.abs(vx) > 0.02 || Math.abs(vy) > 0.02) {
          inertiaFrame = requestAnimationFrame(step);
        } else {
          inertiaFrame = 0;
        }
      };
      inertiaFrame = requestAnimationFrame(step);
    }

    function onWheel(event) {
      event.preventDefault();
      stopMapMotion();
      interacted = true;
      var pt = localPoint(event);
      var unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
      var factor = Math.exp(-event.deltaY * unit * 0.0014);
      zoomAt(pt.x, pt.y, cam.scale * factor);
    }

    function onKeyDown(event) {
      var key = event.key;
      var used = false;
      if (key === "ArrowLeft") {
        cam.x -= 46 / cam.scale;
        used = true;
      } else if (key === "ArrowRight") {
        cam.x += 46 / cam.scale;
        used = true;
      } else if (key === "ArrowUp") {
        cam.y += 46 / cam.scale;
        used = true;
      } else if (key === "ArrowDown") {
        cam.y -= 46 / cam.scale;
        used = true;
      } else if (key === "+" || key === "=") {
        zoomAt(cssW / 2, cssH / 2, cam.scale * 1.22);
        used = true;
      } else if (key === "-" || key === "_") {
        zoomAt(cssW / 2, cssH / 2, cam.scale / 1.22);
        used = true;
      } else if (key === "Home" || key === "0") {
        event.preventDefault();
        resetView();
        return;
      }
      if (used) {
        stopMapMotion();
        interacted = true;
        clampCamera();
        redraw();
        event.preventDefault();
      }
    }

    function onPointerLeave() {
      if (!dragging && pointers.size === 0) setHover(null, null);
    }

    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerup", endPointer);
    stage.addEventListener("pointercancel", endPointer);
    stage.addEventListener("pointerleave", onPointerLeave);
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("keydown", onKeyDown);
    stage.addEventListener("contextmenu", function (event) {
      if (event.pointerType !== "mouse") event.preventDefault();
    });

    var resizeObserver = null;
    var resizeHandler = function () {
      measure();
      if (!interacted) {
        initialCamera();
      } else {
        clampCamera();
      }
      redraw();
    };
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resizeHandler);
      resizeObserver.observe(stage);
    } else {
      window.addEventListener("resize", resizeHandler);
    }

    measure();
    initialCamera();
    render();

    var api = {
      focusRegion: focusRegion,
      flyToRegion: focusRegion,
      resetView: resetView,
      zoomIn: function () {
        zoomBy(1.28);
      },
      zoomOut: function () {
        zoomBy(1 / 1.28);
      },
      setActiveRegion: function (id) {
        activeId = id && regions[id] ? id : null;
        render();
      },
      setLayers: function (next) {
        if (next && typeof next.routes === "boolean") layers.routes = next.routes;
        if (next && typeof next.labels === "boolean") layers.labels = next.labels;
        if (next && typeof next.borders === "boolean") layers.borders = next.borders;
        render();
        if (opts.onLayers) opts.onLayers(getState().layers);
      },
      getState: getState,
      getRenderCount: function () { return renderCount; },
      getStoryScreenPoint: getStoryScreenPoint,
      getDataSummary: function () {
        return {
          landShapes: landShapes.length,
          storyCountries: story.length,
          passiveCountries: passiveCountries.length,
          labels: oceanLabels.length + regionLabels.length + countryLabels.length
        };
      },
      destroy: function () {
        destroyed = true;
        stopMapMotion();
        if (resizeObserver) resizeObserver.disconnect();
        else window.removeEventListener("resize", resizeHandler);
        stage.removeEventListener("pointerdown", onPointerDown);
        stage.removeEventListener("pointermove", onPointerMove);
        stage.removeEventListener("pointerup", endPointer);
        stage.removeEventListener("pointercancel", endPointer);
        stage.removeEventListener("pointerleave", onPointerLeave);
        stage.removeEventListener("wheel", onWheel);
        stage.removeEventListener("keydown", onKeyDown);
      }
    };

    window.AtlasMap._instance = api;
    stage.setAttribute("data-map-ready", "true");
    if (opts.onReady) opts.onReady(api);
    return api;
  }

  window.AtlasMap = {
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
