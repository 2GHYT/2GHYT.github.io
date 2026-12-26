/* ==========================================================================
   The Moonlit Route — homepage choreography
   Overture, animated starfield, circular Canvas earth, the fishing line,
   five-shore dock, rod-cast choreography, project index and quick-jump.
   Classic script; no modules, no dependencies, no runtime data fetches.
   ========================================================================== */
(function () {
  "use strict";

  var ATLAS = window.ATLAS;
  if (!ATLAS) return;
  var regions = ATLAS.regions || {};
  var order = (ATLAS.regionOrder || []).filter(function (id) { return !!regions[id]; });
  var scene = document.querySelector("[data-odyssey]");
  if (!scene) return;

  var reduce = function () {
    return document.documentElement.classList.contains("reduce-motion") ||
      (window.MoonlitMotion && window.MoonlitMotion.isReduced());
  };
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  var WORLD_META = {
    burundi: { tagline: "Where every hill has a name.", rgb: "240, 143, 105" },
    india: { tagline: "Every street is a doorway.", rgb: "255, 173, 77" },
    dubai: { tagline: "Where the desert keeps time.", rgb: "242, 208, 134" },
    london: { tagline: "A city with its own weather.", rgb: "107, 201, 167" },
    ethiopia: { tagline: "Thirteen months of light.", rgb: "255, 138, 99" }
  };

  function metaFor(id) {
    var r = regions[id] || {};
    var m = WORLD_META[id] || {};
    return {
      tagline: m.tagline || r.note || "",
      rgb: m.rgb || hexToRgb(r.mapAccent || r.accent || "#f1d198"),
      href: "./" + (r.world || "worlds/" + id + ".html")
    };
  }

  function hexToRgb(hex) {
    var v = String(hex || "").trim().replace("#", "");
    if (v.length === 3) v = v.charAt(0) + v.charAt(0) + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2);
    var num = parseInt(v, 16);
    if (Number.isNaN(num) || v.length !== 6) return "241, 209, 152";
    return ((num >> 16) & 255) + ", " + ((num >> 8) & 255) + ", " + (num & 255);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  var state = {
    selected: null,
    casting: false,
    navigating: false,
    entered: false,
    overtureOpen: false,
    mapReady: false,
    mapError: false,
    filter: "all",
    paletteOpen: false,
    starsRunning: false
  };

  var mapApi = null;
  var els = {
    overture: $("[data-overture]"),
    header: $("[data-moon-header]"),
    shoreButtons: $$("[data-shore]"),
    currentNum: $("[data-sel-num]"),
    currentName: $("[data-sel-name]"),
    currentPlaces: $("[data-sel-places]"),
    castBtn: $("[data-cast]"),
    castLabel: $("[data-cast-label]"),
    castKicker: $(".cast-button__kicker"),
    direct: $("[data-direct]"),
    directName: $("[data-direct-name]"),
    status: $("[data-map-status]"),
    mapStage: $("[data-map-stage]"),
    mapError: $("[data-map-error]"),
    mapTools: $$("[data-map-zoom], [data-map-reset]"),
    tooltip: $("[data-map-tooltip]"),
    rodTip: $("[data-rod-tip]"),
    lineSvg: $("[data-line-svg]"),
    line: $("[data-line]"),
    lineGlow: $("[data-line-glow]"),
    hook: $("[data-hook]"),
    ripple: $("[data-ripple]"),
    shoreCards: $$(".shore-card"),
    departure: $("[data-departure]"),
    departureName: $("[data-departure-name]"),
    departureLine: $("[data-departure-line]"),
    filters: $("[data-index-filters]"),
    ledger: $("[data-index-ledger]"),
    count: $("[data-index-count]"),
    empty: $("[data-index-empty]"),
    clearFilter: $("[data-clear-filter]"),
    palette: $("[data-palette]"),
    paletteInput: $("[data-palette-input]"),
    paletteList: $("[data-palette-list]"),
    paletteEmpty: $("[data-palette-empty]")
  };

  /* ----------------------------------------------------------------------
     Colour variables for the world buttons / cards
     ---------------------------------------------------------------------- */
  function lushColours() {
    els.shoreButtons.forEach(function (btn) {
      var hex = btn.style.getPropertyValue("--shore") || "#f1d198";
      btn.style.setProperty("--shore-rgb", hexToRgb(hex));
    });
    els.shoreCards.forEach(function (card) {
      var hex = card.style.getPropertyValue("--wc") || "#f1d198";
      card.style.setProperty("--wc-rgb", hexToRgb(hex));
    });
  }

  /* ----------------------------------------------------------------------
     Overture
     ---------------------------------------------------------------------- */
  var OVERTURE_KEY = "moonlit-entered";
  function safeSession(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      sessionStorage.setItem(key, value);
    } catch (e) {}
    return null;
  }

  function setInert(on) {
    $$(".moon-header, #main, .moon-footer").forEach(function (el) {
      if (on) el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    });
  }

  function showOverture() {
    if (!els.overture) return;
    els.overture.hidden = false;
    document.body.classList.add("is-locked");
    state.overtureOpen = true;
    setInert(true);
    var focusTarget = els.overture.querySelector("[data-enter]");
    if (focusTarget) window.setTimeout(function () { try { focusTarget.focus(); } catch (e) {} }, 80);
    els.overture.addEventListener("keydown", trapOverture, true);
  }
  function trapOverture(event) {
    if (event.key !== "Tab") return;
    var items = $$("[data-enter]", els.overture);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  function hideOverture(mode) {
    if (!els.overture || !state.overtureOpen) return;
    state.overtureOpen = false;
    if (window.MoonlitSound) {
      if (mode === "sound") window.MoonlitSound.enable();
      else window.MoonlitSound.disable();
    }
    safeSession(OVERTURE_KEY, "1");
    els.overture.classList.add("is-leaving");
    var wait = reduce() ? 0 : 540;
    window.setTimeout(function () {
      els.overture.hidden = true;
      els.overture.classList.remove("is-leaving");
      document.body.classList.remove("is-locked");
      setInert(false);
      scene.classList.add("is-entered");
      scene.setAttribute("data-entered", "true");
      state.entered = true;
      if (els.lineSvg) els.lineSvg.style.opacity = "";
      scheduleLine();
      if (els.castBtn) { try { els.castBtn.focus({ preventScroll: true }); } catch (e) { els.castBtn.focus(); } }
    }, wait);
  }

  function initOverture() {
    var params = new URLSearchParams(window.location.search || "");
    var skip = params.get("intro") === "0" || safeSession(OVERTURE_KEY) === "1";
    if (!els.overture) {
      scene.classList.add("is-entered");
      state.entered = true;
      return;
    }
    $$("[data-enter]", els.overture).forEach(function (btn) {
      btn.addEventListener("click", function () {
        hideOverture(btn.getAttribute("data-enter") === "sound" ? "sound" : "silent");
      });
    });
    if (skip) {
      els.overture.hidden = true;
      scene.classList.add("is-entered");
      scene.setAttribute("data-entered", "true");
      state.entered = true;
    } else {
      showOverture();
    }
  }

  /* ----------------------------------------------------------------------
     Starfield (one cheap canvas, ~30fps, paused when offscreen/hidden)
     ---------------------------------------------------------------------- */
  var stars = [];
  var starCanvas = $("[data-stars]");
  var starCtx = null;
  var starW = 0, starH = 0, starDpr = 1;
  var starFrame = 0, starLast = 0, starMeteor = null, starNextMeteor = 0;

  function seedRand(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }
  function sizeStars() {
    if (!starCanvas) return;
    var r = scene.getBoundingClientRect();
    starW = Math.max(1, Math.round(r.width));
    starH = Math.max(1, Math.round(r.height));
    starDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    starCanvas.width = Math.round(starW * starDpr);
    starCanvas.height = Math.round(starH * starDpr);
    starCanvas.style.width = starW + "px";
    starCanvas.style.height = starH + "px";
    var rnd = seedRand(1701);
    var count = starW < 600 ? 62 : starW < 1100 ? 110 : 170;
    stars = [];
    for (var i = 0; i < count; i += 1) {
      stars.push({
        x: rnd() * starW,
        y: rnd() * starH,
        r: 0.35 + rnd() * 1.35,
        a: 0.2 + rnd() * 0.65,
        speed: 0.5 + rnd() * 1.3,
        phase: rnd() * Math.PI * 2,
        big: rnd() > 0.9
      });
    }
  }
  function drawStars(now) {
    if (!starCtx || !starW) return;
    var c = starCtx;
    c.setTransform(starDpr, 0, 0, starDpr, 0, 0);
    c.clearRect(0, 0, starW, starH);
    var t = now / 1000;
    for (var i = 0; i < stars.length; i += 1) {
      var s = stars[i];
      var a = reduce() ? s.a : s.a * (0.62 + 0.38 * Math.sin(t * s.speed + s.phase));
      c.globalAlpha = a;
      c.fillStyle = s.big ? "#fff4d4" : "#d6e4ff";
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      c.fill();
      if (s.big && s.r > 1.2) {
        c.globalAlpha = a * 0.45;
        c.strokeStyle = "#fff6de";
        c.lineWidth = 0.7;
        c.beginPath();
        c.moveTo(s.x - 5, s.y); c.lineTo(s.x + 5, s.y);
        c.moveTo(s.x, s.y - 5); c.lineTo(s.x, s.y + 5);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    if (starMeteor && !reduce()) {
      var m = starMeteor;
      var age = now - m.start;
      var p = age / m.dur;
      if (p >= 1) starMeteor = null;
      else {
        var x = m.x + m.dx * p;
        var y = m.y + m.dy * p;
        var grd = c.createLinearGradient(x, y, x - m.dx * 0.14, y - m.dy * 0.14);
        grd.addColorStop(0, "rgba(255,244,214," + (0.85 * (1 - p)) + ")");
        grd.addColorStop(1, "rgba(255,244,214,0)");
        c.strokeStyle = grd;
        c.lineWidth = 1.5;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - m.dx * 0.14, y - m.dy * 0.14);
        c.stroke();
      }
    }
  }
  function starLoop(now) {
    if (!state.starsRunning) return;
    if (now - starLast > 32) {
      var reduced = reduce();
      if (reduced) { drawStars(now); state.starsRunning = false; return; }
      if (!starMeteor && now > starNextMeteor) {
        var rnd = Math.random;
        var startX = starW * (0.25 + rnd() * 0.65);
        var startY = starH * (0.04 + rnd() * 0.3);
        starMeteor = { x: startX, y: startY, dx: (rnd() > 0.5 ? 1 : -1) * (100 + rnd() * 120), dy: 60 + rnd() * 80, start: now, dur: 700 + rnd() * 500 };
        starNextMeteor = now + 6500 + rnd() * 9000;
      }
      drawStars(now);
      starLast = now;
    }
    starFrame = requestAnimationFrame(starLoop);
  }
  function startStars() {
    if (!starCtx) return;
    if (state.starsRunning) return;
    if (reduce()) { drawStars(performance.now()); return; }
    state.starsRunning = true;
    starLast = 0;
    if (!starNextMeteor) starNextMeteor = performance.now() + 2600;
    starFrame = requestAnimationFrame(starLoop);
  }
  function stopStars() {
    state.starsRunning = false;
    if (starFrame) cancelAnimationFrame(starFrame);
    starFrame = 0;
  }
  function initStars() {
    if (!starCanvas) return;
    starCtx = starCanvas.getContext("2d");
    if (!starCtx) return;
    sizeStars();
    drawStars(performance.now());
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !document.hidden) startStars();
          else stopStars();
        });
      }, { threshold: 0.02 });
      io.observe(scene);
    } else {
      startStars();
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopStars();
      else startStars();
    });
    document.addEventListener("moonlit:motion", function () {
      stopStars();
      if (reduce()) drawStars(performance.now());
      else startStars();
    });
    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        sizeStars();
        drawStars(performance.now());
        scheduleLine();
      }, 140);
    });
  }

  /* ----------------------------------------------------------------------
     Selection, line and tooltip
     ---------------------------------------------------------------------- */
  function setThemeFor(id) {
    if (window.MoonlitSound) {
      var r = regions[id];
      window.MoonlitSound.setTheme((r && r.sound) || id);
    }
  }

  function select(id, opts) {
    opts = opts || {};
    if (state.casting || state.navigating) return false;
    if (!regions[id]) return false;
    var changed = state.selected !== id;
    state.selected = id;
    scene.setAttribute("data-selected", id);
    var region = regions[id];
    var meta = metaFor(id);
    scene.style.setProperty("--active-rgb", meta.rgb);
    els.shoreButtons.forEach(function (btn) {
      var on = btn.getAttribute("data-shore") === id;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (els.currentNum) els.currentNum.textContent = region.number || "";
    if (els.currentName) els.currentName.textContent = region.label || id;
    if (els.currentPlaces) els.currentPlaces.textContent = region.placesLabel || "";
    if (els.castLabel) els.castLabel.textContent = "Cast to " + (region.label || id);
    if (els.direct) els.direct.setAttribute("href", meta.href);
    if (els.directName) els.directName.textContent = region.label || id;
    if (els.castKicker && !state.casting) els.castKicker.textContent = "Ready when you are";
    if (mapApi) mapApi.setActiveRegion(id);
    hideTooltip();
    if (changed) {
      if (!opts.silent && state.entered) {
        setThemeFor(id);
        if (window.MoonlitSound) window.MoonlitSound.fx("select", { freq: id === "india" ? 880 : id === "london" ? 659.25 : id === "ethiopia" ? 739.99 : 783.99 });
      }
      if (!opts.silent) {
        if (els.status) els.status.textContent = "The line points to " + region.label + ". " + (region.placesLabel || "") + ". Press C or use Cast the line to travel.";
        var cur = els.currentParent || $("[data-current]");
        if (cur) {
          cur.classList.remove("is-swap");
          void cur.offsetWidth;
          cur.classList.add("is-swap");
        }
      }
    }
    scheduleLine();
    return true;
  }

  var lineScheduled = 0;
  function scheduleLine() {
    if (lineScheduled) return;
    lineScheduled = requestAnimationFrame(function () {
      lineScheduled = 0;
      if (!state.casting) updateLine();
    });
  }

  // All line coordinates live in the fishing-line SVG's own pixel space. On
  // desktop that SVG covers the whole scene; on mobile it covers just the
  // stage, so measuring against the SVG itself keeps the hook on the pin.
  function lineOrigin() {
    return els.lineSvg.getBoundingClientRect();
  }
  function rodPoint() {
    if (!els.rodTip) return null;
    var b = els.rodTip.getBoundingClientRect();
    if (!b.width && !b.height) return null;
    var sr = lineOrigin();
    return { x: b.left + b.width / 2 - sr.left, y: b.top + b.height / 2 - sr.top };
  }
  function pinPoint(id) {
    if (!mapApi || !els.mapStage) return null;
    var local = mapApi.getStoryScreenPoint(id);
    if (!local) return null;
    var r = els.mapStage.getBoundingClientRect();
    var sr = lineOrigin();
    return { x: local.x + r.left - sr.left, y: local.y + r.top - sr.top, stageW: r.width, stageH: r.height, rect: r, sr: sr };
  }
  function curve(s, t) {
    var dx = t.x - s.x;
    var dy = t.y - s.y;
    var dist = Math.hypot(dx, dy);
    var cx = s.x + dx * 0.46;
    var cy = Math.min(s.y, t.y) - Math.max(36, dist * 0.16);
    return { d: "M " + s.x.toFixed(1) + " " + s.y.toFixed(1) + " Q " + cx.toFixed(1) + " " + cy.toFixed(1) + " " + t.x.toFixed(1) + " " + t.y.toFixed(1), cx: cx, cy: cy };
  }
  function quadAt(s, c, t, u) {
    var v = 1 - u;
    return { x: v * v * s.x + 2 * v * u * c.x + u * u * t.x, y: v * v * s.y + 2 * v * u * c.y + u * u * t.y };
  }
  function setSvgViewBox() {
    if (!els.lineSvg) return;
    var sr = els.lineSvg.getBoundingClientRect();
    els.lineSvg.setAttribute("viewBox", "0 0 " + Math.max(1, sr.width) + " " + Math.max(1, sr.height));
    els.lineSvg.setAttribute("preserveAspectRatio", "none");
  }

  function updateLine() {
    if (!els.line || !els.lineSvg || state.casting) return;
    if (!state.selected) return;
    var s = rodPoint();
    var t = pinPoint(state.selected);
    setSvgViewBox();
    if (!s || !t) { els.line.style.opacity = "0"; if (els.lineGlow) els.lineGlow.style.opacity = "0"; return; }
    var r = els.mapStage.getBoundingClientRect();
    var sr = lineOrigin();
    var cx = r.width / 2;
    var cy = r.height / 2;
    var rad = Math.min(r.width, r.height) / 2;
    var distC = Math.hypot(t.x - (r.left - sr.left + cx), t.y - (r.top - sr.top + cy));
    var visible = distC <= rad - 8;
    var c = curve(s, t);
    els.line.setAttribute("d", c.d);
    if (els.lineGlow) els.lineGlow.setAttribute("d", c.d);
    els.line.style.strokeDasharray = "3 8";
    els.line.style.strokeDashoffset = "0";
    els.line.style.opacity = visible ? "0.9" : "0";
    if (els.lineGlow) els.lineGlow.style.opacity = visible ? "0.34" : "0";
    els.hook.hidden = true;
    els.ripple.hidden = true;
  }

  function initLine() {
    if (!els.lineSvg) return;
    setSvgViewBox();
    // A ResizeObserver keeps the SVG coordinate space aligned with the scene.
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function () { setSvgViewBox(); if (!state.casting) scheduleLine(); });
      ro.observe(scene);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { scheduleLine(); });
    window.setTimeout(scheduleLine, 600);
    window.setTimeout(scheduleLine, 1400);
  }

  /* ----------------------------------------------------------------------
     Tooltip
     ---------------------------------------------------------------------- */
  function showTooltip(id, point) {
    if (!els.tooltip || !point) return;
    var region = regions[id];
    if (!region) return;
    els.tooltip.innerHTML = "<strong>" + esc(region.mapLabel || region.label) + "</strong><span>" + esc(region.placesLabel || "") + "</span><small>Click to cast the line</small>";
    var er = $("[data-earth]").getBoundingClientRect();
    var left = clamp(point.clientX - er.left, 72, er.width - 72);
    var top = point.clientY - er.top;
    els.tooltip.style.left = left + "px";
    els.tooltip.style.top = top + "px";
    els.tooltip.hidden = false;
  }
  function hideTooltip() {
    if (els.tooltip) els.tooltip.hidden = true;
  }

  /* ----------------------------------------------------------------------
     Map
     ---------------------------------------------------------------------- */
  function mapFailed() {
    state.mapError = true;
    state.mapReady = false;
    if (els.mapError) els.mapError.hidden = false;
    if (els.mapStage) { els.mapStage.setAttribute("data-map-ready", "false"); els.mapStage.setAttribute("aria-busy", "false"); }
    els.mapTools.forEach(function (b) { b.disabled = true; });
    if (els.status) els.status.textContent = "The earth map could not start. Every shore is still available in the list below.";
    if (els.lineSvg) els.lineSvg.style.opacity = "0";
  }

  function initMap() {
    if (!window.AtlasMap || !window.WORLD_ATLAS_DATA || !els.mapStage) { mapFailed(); return; }
    try {
      mapApi = window.AtlasMap.init(els.mapStage, {
        fitInsets: function (w, h) {
          return { left: w * 0.17, right: w * 0.17, top: h * 0.18, bottom: h * 0.2 };
        },
        onHover: function (id, point) {
          if (state.casting || state.navigating) return;
          if (id && point) showTooltip(id, point);
          else hideTooltip();
        },
        onCountryClick: function (id) {
          if (state.casting || state.navigating) return;
          if (state.selected !== id) select(id, { silent: true });
          cast(id);
        },
        onCamera: function () {
          if (!state.casting) scheduleLine();
        }
      });
      state.mapReady = true;
      if (els.mapStage) els.mapStage.setAttribute("aria-busy", "false");
      if (els.mapTools) els.mapTools.forEach(function (b) { b.disabled = false; });
      if (els.mapError) els.mapError.hidden = true;
      if (state.selected) mapApi.setActiveRegion(state.selected);
      els.mapTools.forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (!mapApi) return;
          if (btn.hasAttribute("data-map-zoom")) {
            if (btn.getAttribute("data-map-zoom") === "in") mapApi.zoomIn();
            else mapApi.zoomOut();
          } else {
            mapApi.resetView();
          }
          if (els.status) els.status.textContent = "Earth view adjusted. Drag to pan; the highlighted countries are clickable.";
        });
      });
      scheduleLine();
      window.setTimeout(scheduleLine, 300);
      window.setTimeout(scheduleLine, 900);
    } catch (err) {
      mapApi = null;
      mapFailed();
      if (window.console && console.error) console.error("Moonlit map:", err);
    }
  }

  /* ----------------------------------------------------------------------
     Docking, keyboard shortcuts and the cast
     ---------------------------------------------------------------------- */
  function bindDock() {
    els.shoreButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-shore");
        if (!id || state.casting || state.navigating) return;
        if (state.selected === id) {
          // A second press on the selected shore casts the line.
          cast(id);
        } else {
          select(id);
        }
      });
      btn.addEventListener("mouseenter", function () {
        if (state.casting || state.navigating) return;
        var id = btn.getAttribute("data-shore");
        if (mapApi && id && id !== state.selected) mapApi.setActiveRegion(id);
      });
      btn.addEventListener("mouseleave", function () {
        if (state.casting || state.navigating) return;
        if (mapApi && state.selected) mapApi.setActiveRegion(state.selected);
      });
    });
    if (els.castBtn) els.castBtn.addEventListener("click", function () { cast(state.selected); });
  }

  function bindShortcuts() {
    document.addEventListener("keydown", function (event) {
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (state.overtureOpen || state.paletteOpen) return;
      var tgt = event.target;
      if (tgt && (tgt.tagName === "INPUT" || tgt.tagName === "TEXTAREA" || tgt.tagName === "SELECT" || tgt.isContentEditable)) return;
      if (state.casting || state.navigating) return;
      var key = event.key;
      if (key >= "1" && key <= "5") {
        var idx = parseInt(key, 10) - 1;
        if (order[idx]) { select(order[idx]); event.preventDefault(); }
      } else if (key === "c" || key === "C") {
        if (state.selected) { cast(state.selected); event.preventDefault(); }
      }
    });
  }

  function lockControls() {
    els.shoreButtons.forEach(function (b) { b.disabled = true; });
    if (els.castBtn) els.castBtn.disabled = true;
    if (els.castKicker) els.castKicker.textContent = "The line is flying";
    if (els.castLabel) els.castLabel.textContent = "Casting the line…";
    scene.setAttribute("aria-busy", "true");
  }

  function showDeparture(id, wait) {
    if (state.navigating) return;
    state.navigating = true;
    var meta = metaFor(id);
    var region = regions[id];
    scene.style.setProperty("--departure-rgb", meta.rgb);
    if (els.departure) {
      els.departure.style.setProperty("--departure-rgb", meta.rgb);
      els.departureName.textContent = region.label || id;
      els.departureLine.textContent = meta.tagline;
      els.departure.hidden = false;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { els.departure.classList.add("is-active"); });
      });
    }
    var href = meta.href;
    window.setTimeout(function () { window.location.href = href; }, wait);
  }

  function finishCast(id, impactPoint) {
    if (!state.casting) return;
    state.casting = false;
    scene.classList.remove("is-casting");
    if (els.hook) els.hook.hidden = true;
    if (els.line) { els.line.style.opacity = "1"; els.line.style.strokeDasharray = "3 8"; els.line.style.strokeDashoffset = "0"; }
    if (els.lineGlow) els.lineGlow.style.opacity = "0.34";
    if (window.MoonlitSound) window.MoonlitSound.fx("hit");
    if (impactPoint && els.ripple) {
      els.ripple.hidden = false;
      els.ripple.setAttribute("transform", "translate(" + impactPoint.x.toFixed(1) + " " + impactPoint.y.toFixed(1) + ")");
      $$("circle", els.ripple).forEach(function (c, i) {
        try {
          c.animate(
            [{ r: "3px", opacity: 0.95, strokeWidth: "2.4px" }, { r: "54px", opacity: 0, strokeWidth: "0.6px" }],
            { duration: 860, delay: i * 130, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" }
          );
        } catch (e) {}
      });
      window.setTimeout(function () { els.ripple.hidden = true; }, 1400);
    }
    window.setTimeout(function () { showDeparture(id, reduce() ? 60 : 360); }, reduce() ? 0 : 180);
  }

  function cast(id) {
    if (state.casting || state.navigating || state.overtureOpen) return;
    id = id || state.selected;
    if (!id || !regions[id]) return;
    if (state.selected !== id) select(id, { silent: true });
    else scene.style.setProperty("--active-rgb", metaFor(id).rgb);
    setThemeFor(id);
    state.casting = true;
    state.castingId = id;
    scene.classList.add("is-casting");
    lockControls();
    hideTooltip();
    var region = regions[id];
    if (els.status) els.status.textContent = "Casting the line to " + region.label + ". Opening the " + region.label + " world.";
    if (window.MoonlitSound) {
      if (window.MoonlitSound.isEnabled()) window.MoonlitSound.fx("cast");
    }
    var reduced = reduce();
    if (reduced || state.mapError || !mapApi) {
      state.casting = false;
      if (els.status) els.status.textContent = "Opening the " + region.label + " world.";
      if (reduced) window.setTimeout(function () { showDeparture(id, 100); }, 80);
      else showDeparture(id, 340);
      return;
    }

    // Focus the map on the chosen country while the rod winds up; the hook
    // recalculates its target each frame, so it follows the flying camera.
    var flyPromise = mapApi.focusRegion(id);
    var startAt = performance.now();
    var duration = 980;
    var hitPoint = null;
    var startPoint = null;

    function frame(now) {
      if (!state.casting) return;
      var t = clamp((now - startAt) / duration, 0, 1);
      var eased = easeInOut(t);
      var s = rodPoint();
      startPoint = s;
      var target = pinPoint(id);
      if (!s || !target) return;
      hitPoint = { x: target.x, y: target.y };
      var c = curve(s, target);
      setSvgViewBox();
      els.line.setAttribute("d", c.d);
      els.lineGlow.setAttribute("d", c.d);
      try {
        var len = Math.max(1, els.line.getTotalLength());
        var draw = easeOut(t);
        els.line.style.strokeDasharray = len + " " + len;
        els.line.style.strokeDashoffset = String(len * (1 - draw));
        els.lineGlow.style.strokeDasharray = len + " " + len;
        els.lineGlow.style.strokeDashoffset = String(len * (1 - draw));
      } catch (e) {}
      els.line.style.opacity = "1";
      els.lineGlow.style.opacity = "0.55";
      var hp = quadAt(s, { x: c.cx, y: c.cy }, target, eased);
      els.hook.hidden = false;
      els.hook.setAttribute("transform", "translate(" + hp.x.toFixed(1) + " " + hp.y.toFixed(1) + ")");
      if (t < 1) requestAnimationFrame(frame);
      else finishCast(id, hitPoint || target);
    }
    requestAnimationFrame(frame);
    // If the map focus fails for any reason, still finish the cast so the
    // visitor is never stranded in a half-animated state.
    if (flyPromise && flyPromise.catch) flyPromise.catch(function () {});
  }

  /* ----------------------------------------------------------------------
     Project index
     ---------------------------------------------------------------------- */
  function initFilters() {
    if (!els.ledger || !els.filters) return;
    var filters = ATLAS.filters || [{ id: "all", label: "All disciplines" }];
    els.filters.innerHTML = filters.map(function (f) {
      return '<button class="filter-btn" type="button" data-filter="' + esc(f.id) + '" aria-pressed="' + (f.id === "all" ? "true" : "false") + '">' + esc(f.label) + "</button>";
    }).join("");

    var projects = ATLAS.projects || [];
    els.ledger.innerHTML = projects.map(function (p, i) {
      var tags = (p.tags || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
      var plateAlt = p.plate ? "Technical illustration for " + p.title : "";
      return '<article class="project-card" data-project="' + esc(p.id) + '" data-filters="' + esc((p.filters || []).join(" ")) + '" style="--card-delay:' + (i * 70) + 'ms">' +
        (p.plate ? '<div class="project-card__media"><img src="./' + esc(p.plate) + '" width="1600" height="900" loading="lazy" decoding="async" alt="' + esc(plateAlt) + '"></div>' : "") +
        '<div class="project-card__body">' +
          '<div class="project-card__top"><span class="project-card__num">' + esc(p.number || "") + '</span><span class="project-card__kicker">' + esc(p.kicker || "") + '</span><span class="project-card__status">' + esc(p.status || "Project") + "</span></div>" +
          '<h3 class="project-card__title"><a href="./' + esc(p.chapter) + '">' + esc(p.title) + "</a></h3>" +
          '<p class="project-card__blurb">' + esc(p.blurb) + "</p>" +
          '<ul class="project-card__tags">' + tags + "</ul>" +
          '<div class="project-card__foot"><span class="project-card__stack">' + esc(p.stack || "") + '</span><a class="project-card__link" href="./' + esc(p.chapter) + '">Open field notebook <span aria-hidden="true">→</span></a></div>' +
        "</div></article>";
    }).join("");

    function applyFilter(id) {
      if (!filters.some(function (f) { return f.id === id; })) id = "all";
      state.filter = id;
      $$("[data-filter]", els.filters).forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-filter") === id ? "true" : "false");
      });
      var shown = 0;
      $$(".project-card", els.ledger).forEach(function (card) {
        var list = (card.getAttribute("data-filters") || "").split(/\s+/);
        var show = id === "all" || list.indexOf(id) !== -1;
        card.hidden = !show;
        if (show) shown += 1;
      });
      if (els.count) els.count.textContent = String(shown).padStart(2, "0") + (shown === 1 ? " project" : " projects");
      if (els.empty) els.empty.hidden = shown !== 0;
      if (els.status) els.status.textContent = shown + " projects shown" + (id === "all" ? "" : " in " + id) + ".";
    }
    els.filters.addEventListener("click", function (event) {
      var btn = event.target.closest ? event.target.closest("[data-filter]") : null;
      if (btn) applyFilter(btn.getAttribute("data-filter"));
    });
    if (els.clearFilter) els.clearFilter.addEventListener("click", function () { applyFilter("all"); });
    applyFilter("all");
  }

  /* ----------------------------------------------------------------------
     Quick-jump palette
     ---------------------------------------------------------------------- */
  var paletteEntries = [];
  var paletteIndex = 0;
  var paletteFiltered = [];
  var paletteLastFocus = null;

  function buildPaletteEntries() {
    paletteEntries = [];
    order.forEach(function (id) {
      var r = regions[id];
      paletteEntries.push({
        kind: "World",
        label: r.number + " · " + r.label,
        hint: r.placesLabel || "Step inside",
        href: "./" + (r.world || "worlds/" + id + ".html"),
        keywords: [r.label, r.country, r.placesLabel, r.chapterType, r.note].join(" ")
      });
    });
    (ATLAS.projects || []).forEach(function (p) {
      paletteEntries.push({
        kind: "Project",
        label: p.shortTitle || p.title,
        hint: p.kicker || "Field notebook",
        href: "./" + p.chapter,
        keywords: [p.title, p.kicker, p.blurb, p.stack, (p.tags || []).join(" ")].join(" ")
      });
    });
    [
      { kind: "Page", label: "About & full CV", hint: "Origin story, principles, CV", href: "./about-burundi.html", keywords: "about cv biography print education skills experience" },
      { kind: "Page", label: "Printable CV", hint: "A4 print view", href: "./about-burundi.html#cv", keywords: "cv curriculum vitae print resume pdf" },
      { kind: "Page", label: "Project index", hint: "Filter all build notebooks", href: "#work", keywords: "projects work portfolio portfolio index" },
      { kind: "Page", label: "How this world was made", hint: "Method, data & credits", href: "#method", keywords: "method natural earth offline accessibility credits" }
    ].forEach(function (e) { paletteEntries.push(e); });
  }

  function renderPalette() {
    var q = (els.paletteInput.value || "").trim().toLowerCase();
    paletteFiltered = paletteEntries.filter(function (e) {
      if (!q) return true;
      return (e.label + " " + e.hint + " " + (e.keywords || "")).toLowerCase().indexOf(q) !== -1;
    }).map(function (e, index) {
      // Rank label matches above body/keyword matches; otherwise "unit 4004"
      // would surface the London world before the Unit 4004 project.
      var label = (e.label || "").toLowerCase();
      var hint = (e.hint || "").toLowerCase();
      var keywords = (e.keywords || "").toLowerCase();
      var score = 0;
      if (!q) score = 0;
      else if (label === q) score = 120;
      else if (label.indexOf(q) === 0) score = 100;
      else if (label.indexOf(q) !== -1) score = 85;
      else if (hint.indexOf(q) !== -1) score = 55;
      else score = 30;
      if (e.kind === "Project" && q && label.indexOf(q) !== -1) score += 10;
      return { entry: e, score: score, index: index };
    }).sort(function (a, b) { return b.score - a.score || a.index - b.index; }).map(function (x) { return x.entry; });
    if (paletteIndex >= paletteFiltered.length) paletteIndex = Math.max(0, paletteFiltered.length - 1);
    els.paletteList.innerHTML = paletteFiltered.map(function (e, i) {
      return '<li class="qj-item' + (i === paletteIndex ? " is-active" : "") + '" role="option" id="qj-opt-' + i + '" aria-selected="' + (i === paletteIndex ? "true" : "false") + '" data-qj="' + i + '">' +
        '<span class="qj-item__kind">' + esc(e.kind) + '</span><span class="qj-item__label">' + esc(e.label) + '</span><span class="qj-item__hint">' + esc(e.hint) + "</span></li>";
    }).join("");
    els.paletteEmpty.hidden = paletteFiltered.length !== 0;
    if (els.paletteInput) {
      if (paletteFiltered.length) els.paletteInput.setAttribute("aria-activedescendant", "qj-opt-" + paletteIndex);
      else els.paletteInput.removeAttribute("aria-activedescendant");
    }
    var active = $(".qj-item.is-active", els.paletteList);
    if (active && active.scrollIntoView) {
      try { active.scrollIntoView({ block: "nearest" }); } catch (e) {}
    }
  }

  function openPalette() {
    if (!els.palette || state.paletteOpen) return;
    if (typeof els.palette.showModal !== "function") return;
    paletteLastFocus = document.activeElement;
    paletteIndex = 0;
    els.paletteInput.value = "";
    renderPalette();
    els.palette.showModal();
    state.paletteOpen = true;
    try { els.paletteInput.focus(); } catch (e) {}
  }
  function closePalette() {
    if (!els.palette || !state.paletteOpen) return;
    try { els.palette.close(); } catch (e) {}
  }
  function choosePalette(index) {
    var e = paletteFiltered[index];
    if (!e) return;
    state.paletteOpen = false;
    try { els.palette.close(); } catch (err) {}
    var href = e.href;
    if (href.charAt(0) === "#") {
      var target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
      if (history.replaceState) history.replaceState(null, "", href);
      if (paletteLastFocus && paletteLastFocus.focus) { try { paletteLastFocus.focus(); } catch (e2) {} }
    } else {
      window.location.href = href;
    }
  }
  function initPalette() {
    if (!els.palette) return;
    buildPaletteEntries();
    $$("[data-open-palette]").forEach(function (btn) {
      btn.addEventListener("click", openPalette);
    });
    var close = $("[data-close-palette]", els.palette);
    if (close) close.addEventListener("click", closePalette);
    els.paletteInput.addEventListener("input", function () { paletteIndex = 0; renderPalette(); });
    els.paletteInput.setAttribute("aria-controls", "qj-list");
    els.paletteInput.setAttribute("role", "combobox");
    els.paletteInput.setAttribute("aria-expanded", "true");
    els.paletteList.id = "qj-list";
    els.paletteList.setAttribute("role", "listbox");
    els.paletteInput.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (paletteFiltered.length) { paletteIndex = (paletteIndex + 1) % paletteFiltered.length; renderPalette(); }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (paletteFiltered.length) { paletteIndex = (paletteIndex - 1 + paletteFiltered.length) % paletteFiltered.length; renderPalette(); }
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (paletteFiltered[paletteIndex]) choosePalette(paletteIndex);
      } else if (event.key === "Escape") {
        // A type="search" input would otherwise swallow the first Escape to
        // clear its text and leave the dialog open. Close the palette first.
        event.preventDefault();
        event.stopPropagation();
        closePalette();
      }
    });
    els.paletteList.addEventListener("click", function (event) {
      var li = event.target.closest ? event.target.closest("[data-qj]") : null;
      if (li) choosePalette(parseInt(li.getAttribute("data-qj"), 10));
    });
    els.palette.addEventListener("click", function (event) {
      if (event.target === els.palette) closePalette();
    });
    els.palette.addEventListener("close", function () { state.paletteOpen = false; });
    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && (event.key === "k" || event.key === "K")) {
        event.preventDefault();
        if (state.paletteOpen) closePalette();
        else openPalette();
      }
    });
  }

  /* ----------------------------------------------------------------------
     Boot
     ---------------------------------------------------------------------- */
  function init() {
    lushColours();
    initOverture();
    initStars();
    initMap();
    bindDock();
    bindShortcuts();
    initFilters();
    initPalette();
    initLine();

    var params = new URLSearchParams(window.location.search || "");
    var wanted = params.get("shore");
    var initial = wanted && regions[wanted] ? wanted : (order[0] || null);
    if (initial) select(initial, { silent: true });

    window.addEventListener("pageshow", function () {
      if (!state.casting) scheduleLine();
    });
    window.addEventListener("load", function () { scheduleLine(); });
  }

  window.Odyssey = {
    getState: function () {
      return {
        selected: state.selected,
        casting: state.casting,
        navigating: state.navigating,
        entered: state.entered,
        overtureOpen: state.overtureOpen,
        mapReady: state.mapReady,
        mapError: state.mapError,
        filter: state.filter,
        paletteOpen: state.paletteOpen,
        sound: window.MoonlitSound ? window.MoonlitSound.getState() : null
      };
    },
    select: select,
    cast: cast,
    order: order.slice()
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
