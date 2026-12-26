/* ==========================================================================
   The Moonlit Route — shared story UI
   Motion preference, ambient-sound controls, header state, world menu,
   reveal-on-scroll and footer year. Loaded after soundscape.js on the home
   and world pages. No dependencies.
   ========================================================================== */
(function () {
  "use strict";

  var docEl = document.documentElement;
  var root = docEl;
  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var STORE_MOTION = "moonlit-motion";

  function readMotionPref() {
    try { return localStorage.getItem(STORE_MOTION); } catch (e) { return null; }
  }
  function saveMotionPref(v) {
    try { localStorage.setItem(STORE_MOTION, v); } catch (e) {}
  }
  function isReduced() { return docEl.classList.contains("reduce-motion"); }

  function paintMotion() {
    var reduced = isReduced();
    var buttons = document.querySelectorAll("[data-motion-toggle]");
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.setAttribute("aria-pressed", reduced ? "true" : "false");
      btn.setAttribute("aria-label", reduced ? "Restore full motion" : "Reduce motion");
      var label = btn.querySelector("[data-motion-label]");
      if (label) label.textContent = reduced ? "Motion reduced" : "Motion on";
    });
  }

  function applyMotion(reduced, persist) {
    docEl.classList.toggle("reduce-motion", !!reduced);
    if (persist) saveMotionPref(reduced ? "reduce" : "full");
    paintMotion();
    if (reduced) document.querySelectorAll("[data-reveal]").forEach(function (el) { el.classList.add("is-in"); });
    try { document.dispatchEvent(new CustomEvent("moonlit:motion", { detail: { reduced: !!reduced } })); } catch (e) {}
  }

  function initMotion() {
    var stored = readMotionPref();
    var reduced = stored ? stored === "reduce" : !!(motionQuery && motionQuery.matches);
    applyMotion(reduced, false);
    if (motionQuery && motionQuery.addEventListener) {
      motionQuery.addEventListener("change", function (event) {
        if (!readMotionPref()) applyMotion(event.matches, false);
      });
    }
    var buttons = document.querySelectorAll("[data-motion-toggle]");
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener("click", function () {
        applyMotion(!isReduced(), true);
      });
    });
  }

  /* ---- sound ------------------------------------------------------------ */

  function paintSound(enabled) {
    var buttons = document.querySelectorAll("[data-sound-toggle]");
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
      btn.setAttribute("aria-label", enabled ? "Turn ambient sound off" : "Turn ambient sound on");
      var label = btn.querySelector("[data-sound-label]");
      if (label) label.textContent = enabled ? (btn.getAttribute("data-label-on") || "Sound on") : (btn.getAttribute("data-label-off") || "Sound off");
      var hint = btn.querySelector("[data-sound-hint]");
      if (hint) hint.textContent = enabled ? "Now playing" : "Original score";
    });
  }

  function initSound() {
    var sound = window.MoonlitSound;
    if (!sound) return;
    document.addEventListener("moonlit:sound", function (event) {
      paintSound(!!(event.detail && event.detail.enabled));
    });
    paintSound(sound.isEnabled());
    var buttons = document.querySelectorAll("[data-sound-toggle]");
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener("click", function () {
        var next = sound.toggle();
        paintSound(!!next);
      });
    });
  }

  /* ---- header ----------------------------------------------------------- */

  function initHeader() {
    var header = document.querySelector("[data-moon-header]");
    if (!header) return;
    var ticking = false;
    function update() {
      var stuck = (window.scrollY || window.pageYOffset || 0) > 26;
      header.classList.toggle("is-stuck", stuck);
      ticking = false;
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
  }

  function initWorldMenu() {
    var menus = document.querySelectorAll("[data-world-menu]");
    Array.prototype.forEach.call(menus, function (menu) {
      var summary = menu.querySelector("summary");
      document.addEventListener("click", function (event) {
        if (menu.open && !menu.contains(event.target)) menu.open = false;
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && menu.open) {
          menu.open = false;
          if (summary && summary.focus) summary.focus();
        }
      });
      menu.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () { menu.open = false; });
      });
    });
  }

  /* ---- reveal on scroll -------------------------------------------------- */

  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!items.length) return;
    if (isReduced() || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
    items.forEach(function (el) { io.observe(el); });
    // Anything already in view after load should not be left invisible if the
    // observer is late (some older WebViews).
    window.setTimeout(function () {
      items.forEach(function (el) {
        if (el.classList.contains("is-in")) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.92 && r.bottom > 0) el.classList.add("is-in");
      });
    }, 700);
  }

  function initYear() {
    var year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = year; });
  }

  function boot() {
    root.classList.add("has-js");
    initMotion();
    initSound();
    if (window.MoonlitSound) {
      var theme = document.body.getAttribute("data-sound") || "moon";
      try { window.MoonlitSound.init({ theme: theme }); } catch (e) {}
      // init() may have changed state (stored "on"); repaint.
      paintSound(window.MoonlitSound.isEnabled());
    }
    initHeader();
    initWorldMenu();
    initReveal();
    initYear();
    window.addEventListener("pageshow", function () {
      paintMotion();
      paintSound(window.MoonlitSound ? window.MoonlitSound.isEnabled() : false);
      initHeader();
    });
  }

  window.MoonlitMotion = {
    isReduced: isReduced,
    set: function (reduced) { applyMotion(!!reduced, true); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
