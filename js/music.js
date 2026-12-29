/* ==========================================================================
   The Moonlit Route — always-on recorded score
   window.MoonlitMusic. Each world has a real, credited, openly licensed
   recording. There is no sound toggle or quiet entry: the score is part of
   the work. Browsers may block audio before a page has had a user gesture;
   in that one case a single tap/keypress starts it immediately and a small
   nudge invites that tap. Nothing here is synthesised.
   Track metadata: assets/data/tracks.js (window.MOONLIT_TRACKS).
   ========================================================================== */
(function () {
  "use strict";

  var TRACKS = window.MOONLIT_TRACKS || {};
  var script = document.currentScript;
  var ROOT = "";
  if (script && script.src) {
    try { ROOT = new URL("../", script.src).href; } catch (e) {}
  }
  var STORE = "moonlit-score-v1:";
  var FADE_IN = 1250;
  var CROSSFADE = 800;
  // Background level: deliberately quiet — the score should sit under reading,
  // conversation and video. No track may exceed this cap.
  var TARGET_VOLUME = 0.27;

  /* Embedded world (opened inside the homepage portal): the parent page owns
     the single, uninterrupted recording. The child never starts a second score;
     it simply reports its theme and relays links to the parent. */
  var EMBEDDED = false;
  try { EMBEDDED = window.parent !== window && /[?&]embed=1(?:&|$)/.test(location.search); } catch (e) {}
  if (EMBEDDED) {
    var embeddedTheme = "moon";
    function postToParent(type, data) {
      try {
        var msg = data || {};
        msg.type = type;
        window.parent.postMessage(msg, "*");
      } catch (e) {}
    }
    window.MoonlitMusic = {
      embedded: true,
      init: function (opts) {
        embeddedTheme = (opts && opts.theme) || (document.body && document.body.getAttribute("data-sound")) || "moon";
        postToParent("moonlit:world-ready", { id: embeddedTheme });
      },
      setTheme: function (id) { if (id) embeddedTheme = id; postToParent("moonlit:world-theme", { id: id }); },
      preload: function () {},
      ensurePlaying: function () { postToParent("moonlit:world-theme", { id: embeddedTheme }); },
      getTracks: function () { return TRACKS; },
      getState: function () {
        return {
          theme: embeddedTheme, playing: true, anyPlaying: true, blocked: false,
          ready: true, started: true, supported: true, error: null, embedded: true,
          currentTime: 0, duration: 0, track: TRACKS[embeddedTheme] || null
        };
      }
    };
    return;
  }

  var players = {};
  var ramps = {};
  var desired = null;
  var state = {
    theme: "moon",
    supported: typeof window.Audio !== "undefined",
    blocked: false,
    ready: false,
    error: null,
    started: false
  };
  var gestureBound = false;
  var gestureHandler = null;

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function trackFor(id) { return TRACKS[id] || TRACKS.moon || null; }
  function urlFor(track) { return ROOT + "assets/audio/" + track.file; }
  function validTheme(id) { return !!TRACKS[id]; }

  function storedTime(id) {
    try { return Number(sessionStorage.getItem(STORE + id)) || 0; } catch (e) { return 0; }
  }
  function saveTime(id, time) {
    try { if (id && time > 0) sessionStorage.setItem(STORE + id, String(Math.round(time))); } catch (e) {}
  }
  function saveCurrent() {
    if (desired && players[desired] && !players[desired].paused) saveTime(desired, players[desired].currentTime);
  }

  function audioState() {
    var a = desired ? players[desired] : null;
    var playing = !!(a && !a.paused && !a.ended);
    var anyPlaying = Object.keys(players).some(function (k) {
      var p = players[k];
      return p && !p.paused && !p.ended;
    });
    return {
      theme: state.theme,
      volume: a ? Number(a.volume.toFixed(3)) : 0,
      playing: playing,
      anyPlaying: anyPlaying,
      blocked: state.blocked,
      ready: state.ready,
      started: state.started,
      supported: state.supported,
      error: state.error,
      currentTime: a ? Number(a.currentTime.toFixed(2)) : 0,
      duration: a && isFinite(a.duration) ? Number(a.duration.toFixed(2)) : 0,
      track: trackFor(desired) || null
    };
  }

  function dispatch() {
    var detail = audioState();
    document.documentElement.setAttribute("data-music-state", detail.playing ? "playing" : state.blocked ? "blocked" : state.error ? "error" : "loading");
    paintCredits();
    try { document.dispatchEvent(new CustomEvent("moonlit:music", { detail: detail })); } catch (e) {}
  }

  function paintCredits() {
    var t = trackFor(desired);
    if (!t) return;
    $$("[data-track-title]").forEach(function (el) { el.textContent = t.title || ""; });
    $$("[data-track-artist]").forEach(function (el) { el.textContent = t.artist || ""; });
    $$("[data-track-credit]").forEach(function (el) { el.textContent = t.creditShort || t.title || "Recorded score"; });
    $$("[data-score-label]").forEach(function (el) { el.textContent = "Score on"; });
    $$("[data-track-full]").forEach(function (el) {
      el.textContent = "";
      var strong = document.createElement("strong");
      strong.textContent = t.title || "Score";
      el.appendChild(strong);
      if (t.artist) { el.appendChild(document.createTextNode(" · " + t.artist)); }
      if (t.licence) { el.appendChild(document.createTextNode(" · " + t.licence)); }
      if (t.note) { el.appendChild(document.createTextNode(" · " + t.note)); }
      if (t.source) {
        var a = document.createElement("a");
        a.href = t.source; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.textContent = "Listen / source ↗";
        el.appendChild(document.createTextNode(" · "));
        el.appendChild(a);
      }
    });
  }

  function ensurePlayer(id) {
    if (players[id]) return players[id];
    var track = trackFor(id);
    if (!track || !state.supported) return null;
    var a = new Audio();
    a.preload = "auto";
    a.loop = true;
    a.volume = 0;
    a.setAttribute("playsinline", "");
    a.src = urlFor(track);
    a.__id = id;
    a.__seeked = false;
    a.addEventListener("loadedmetadata", function () {
      if (!a.__seeked) {
        a.__seeked = true;
        var t = storedTime(id);
        if (t > 1 && isFinite(a.duration) && t < a.duration - 4) {
          try { a.currentTime = t; } catch (e) {}
        }
      }
      if (desired === id) attemptPlay(a);
    });
    a.addEventListener("playing", function () {
      if (desired !== id) return;
      state.playing = true;
      state.blocked = false;
      state.ready = true;
      state.started = true;
      state.error = null;
      ramp(id, Math.min(track.volume == null ? TARGET_VOLUME : track.volume, TARGET_VOLUME), FADE_IN);
      // Gently retire every other track only after the new one is audible.
      Object.keys(players).forEach(function (other) {
        if (other !== id && players[other] && !players[other].paused) rampToSilence(other, CROSSFADE);
      });
      dispatch();
    });
    a.addEventListener("pause", function () {
      if (desired === id) dispatch();
    });
    a.addEventListener("timeupdate", function () {
      if (desired === id && !a.paused) {
        // Persist a coarse resume point so navigation never restarts cold.
        if (Math.floor(a.currentTime) % 2 === 0) saveTime(id, a.currentTime);
      }
    });
    a.addEventListener("error", function () {
      if (desired === id) {
        state.error = "Could not load the score";
        state.blocked = false;
        dispatch();
      }
    });
    players[id] = a;
    return a;
  }

  function ramp(id, target, ms) {
    var p = players[id];
    if (!p) return;
    if (ramps[id]) cancelAnimationFrame(ramps[id].raf);
    var from = p.volume;
    var startedAt = performance.now();
    var handle = { raf: 0 };
    ramps[id] = handle;
    function tick(now) {
      var t = ms <= 0 ? 1 : clamp((now - startedAt) / ms, 0, 1);
      p.volume = clamp(from + (target - from) * t, 0, 1);
      if (t < 1) handle.raf = requestAnimationFrame(tick);
      else { p.volume = target; if (target === 0 && desired !== id) { try { p.pause(); } catch (e) {} } }
    }
    handle.raf = requestAnimationFrame(tick);
  }

  function rampToSilence(id, ms) {
    if (ramps[id]) cancelAnimationFrame(ramps[id].raf);
    var p = players[id];
    if (!p) return;
    var from = p.volume;
    var startedAt = performance.now();
    var handle = { raf: 0 };
    ramps[id] = handle;
    function tick(now) {
      var t = ms <= 0 ? 1 : clamp((now - startedAt) / ms, 0, 1);
      p.volume = clamp(from * (1 - t), 0, 1);
      if (t < 1) handle.raf = requestAnimationFrame(tick);
      else { try { p.pause(); p.currentTime = 0; } catch (e) {} saveTime(id, 0); }
    }
    handle.raf = requestAnimationFrame(tick);
  }

  function attemptPlay(a) {
    if (!a) return;
    if (desired !== a.__id) return;
    var p;
    try { p = a.play(); } catch (e) { onPlayRejected(e); return; }
    if (p && p.then) {
      p.then(function () {
        if (desired === a.__id) {
          state.blocked = false;
          if (a.paused) { state.playing = false; } else state.playing = true;
          dispatch();
        }
      }).catch(function (err) {
        if (desired !== a.__id) return;
        if (err && (err.name === "AbortError" || err.name === "NotSupportedError")) {
          if (err.name === "NotSupportedError") { state.error = "Score format not supported"; dispatch(); }
          return;
        }
        onPlayRejected(err);
      });
    }
  }

  function onPlayRejected(err) {
    state.blocked = true;
    state.playing = false;
    state.error = null;
    bindGesture();
    dispatch();
  }

  function bindGesture() {
    if (gestureBound) return;
    gestureBound = true;
    gestureHandler = function () {
      var a = desired ? players[desired] : null;
      if (a) attemptPlay(a);
    };
    ["pointerdown", "touchstart", "keydown", "click"].forEach(function (evt) {
      document.addEventListener(evt, gestureHandler, { capture: true, passive: true });
    });
  }
  function unbindGesture() {
    if (!gestureBound || !gestureHandler) return;
    gestureBound = false;
    ["pointerdown", "touchstart", "keydown", "click"].forEach(function (evt) {
      document.removeEventListener(evt, gestureHandler, { capture: true });
    });
    gestureHandler = null;
  }

  function preload(id) {
    if (!validTheme(id)) return;
    ensurePlayer(id);
  }

  function switchTheme(id) {
    if (!validTheme(id)) id = validTheme("moon") ? "moon" : Object.keys(TRACKS)[0];
    if (!id) return;
    if (desired === id) { ensurePlaying(); return; }
    // Same recording used by two themes (e.g. Iwacu is both the entry theme and
    // Burundi): keep the audio element running, only relabel the theme.
    if (desired && trackFor(desired) && trackFor(id) && trackFor(desired).file === trackFor(id).file) {
      state.theme = id;
      state.blocked = false;
      state.error = null;
      dispatch();
      ensurePlaying();
      return;
    }
    desired = id;
    state.theme = id;
    state.blocked = false;
    state.error = null;
    state.ready = false;
    dispatch();
    var a = ensurePlayer(id);
    if (!a) return;
    if (a.readyState >= 2 && !a.__seeked) {
      a.__seeked = true;
      var t = storedTime(id);
      if (t > 1 && isFinite(a.duration) && t < a.duration - 4) { try { a.currentTime = t; } catch (e) {} }
    }
    attemptPlay(a);
  }

  function ensurePlaying() {
    if (!desired) return;
    var a = players[desired] || ensurePlayer(desired);
    if (a) {
      if (a.paused) attemptPlay(a);
      else if (state.blocked) { state.blocked = false; dispatch(); }
    }
  }

  function init(opts) {
    if (state.started) { return; }
    state.started = true;
    opts = opts || {};
    var theme = opts.theme || (document.body && document.body.getAttribute("data-sound")) || "moon";
    if (!validTheme(theme)) theme = validTheme("moon") ? "moon" : Object.keys(TRACKS)[0];
    desired = theme;
    state.theme = theme;
    paintCredits();
    dispatch();
    if (!theme) { state.error = "No score tracks configured"; dispatch(); return; }
    preload(theme);
    switchTheme(theme);
    window.addEventListener("pagehide", saveCurrent);
    window.addEventListener("beforeunload", saveCurrent);
    window.addEventListener("pageshow", function () {
      var a = desired ? players[desired] : null;
      if (a && a.paused && !state.blocked) ensurePlaying();
      dispatch();
    });
    document.addEventListener("visibilitychange", function () {
      // The score is meant to stay with you; only persist the resume point.
      if (document.hidden) saveCurrent(); else ensurePlaying();
    });
  }

  window.MoonlitMusic = {
    init: init,
    setTheme: switchTheme,
    preload: preload,
    ensurePlaying: ensurePlaying,
    getState: audioState,
    getTracks: function () { return TRACKS; }
  };

  /* Compatibility for any older callers of MoonlitSound's score methods:
     the score is no longer optional, so enable/disable are no-ops and state
     is reported from MoonlitMusic where available. */
  if (window.MoonlitSound) {
    window.MoonlitSound.setTheme = function (id) { if (validTheme(id)) switchTheme(id); };
  }
})();
