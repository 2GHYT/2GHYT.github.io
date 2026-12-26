/* ==========================================================================
   The Moonlit Route — shared story UI
   Motion preference, always-on score indicators, header state, world menu,
   reveal-on-scroll and footer year. Loaded after music.js on home and worlds.
   There is no sound toggle: the recorded score is always part of the story.
   ========================================================================== */
(function () {
  "use strict";

  var docEl = document.documentElement;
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
      btn.addEventListener("click", function () { applyMotion(!isReduced(), true); });
    });
  }

  /* ---- always-on score --------------------------------------------------- */

  var nudge = null;
  function ensureNudge() {
    if (nudge) return nudge;
    nudge = document.createElement("button");
    nudge.type = "button";
    nudge.className = "music-nudge";
    nudge.setAttribute("data-music-nudge", "");
    nudge.setAttribute("aria-live", "polite");
    nudge.innerHTML = '<span class="music-nudge__bars sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>Tap anywhere for the score</span>';
    nudge.hidden = true;
    nudge.addEventListener("click", function () {
      if (window.MoonlitMusic) window.MoonlitMusic.ensurePlaying();
    });
    document.body.appendChild(nudge);
    return nudge;
  }

  function paintMusic(state) {
    state = state || (window.MoonlitMusic ? window.MoonlitMusic.getState() : null);
    if (!state) return;
    docEl.setAttribute("data-music-state", state.playing ? "playing" : state.blocked ? "blocked" : state.error ? "error" : "loading");
    var badges = document.querySelectorAll("[data-score-indicator]");
    Array.prototype.forEach.call(badges, function (badge) {
      var label = badge.querySelector("[data-score-label]");
      if (label) label.textContent = "Score on";
      badge.setAttribute("title", state.track ? (state.track.title + " — " + state.track.artist) : "Recorded score");
    });
    var n = ensureNudge();
    n.hidden = !(state.blocked && document.body.getAttribute("data-music-state") !== "hidden");
  }

  function initMusic() {
    var music = window.MoonlitMusic;
    if (!music) return;
    document.addEventListener("moonlit:music", function (event) { paintMusic(event.detail); });
    var theme = document.body.getAttribute("data-sound") || "moon";
    try { music.init({ theme: theme }); } catch (e) {}
    paintMusic(music.getState());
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
    document.documentElement.classList.add("has-js");
    initMotion();
    initMusic();
    initHeader();
    initWorldMenu();
    initReveal();
    initYear();
    window.addEventListener("pageshow", function () {
      paintMotion();
      paintMusic();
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
