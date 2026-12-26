/* ==========================================================================
   The Moonlit Route — interaction sound effects (Web Audio, no files)
   window.MoonlitSound. Background music is a set of real, credited recordings
   handled by js/music.js; this file only supplies small designed effects for
   choosing a shore, the cast, ingoma pads, block-print, pours and weather.
   Sound is always part of the experience; there is no mute/toggle state.
   ========================================================================== */
(function () {
  "use strict";

  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var master = null;
  var fxBus = null;
  var noiseBuf = null;
  var supported = !!AC;
  var currentTheme = "moon";

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function now() { return ctx ? ctx.currentTime : 0; }

  function makeNoise() {
    var len = Math.floor(ctx.sampleRate * 2);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function ensureContext() {
    if (ctx || !supported) return ctx;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.7;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 20;
      comp.ratio.value = 4;
      comp.attack.value = 0.01;
      comp.release.value = 0.25;
      master.connect(comp);
      comp.connect(ctx.destination);
      fxBus = ctx.createGain();
      fxBus.gain.value = 0.82;
      fxBus.connect(master);
      noiseBuf = makeNoise();
    } catch (e) {
      supported = false;
      ctx = null;
    }
    return ctx;
  }

  function wake() {
    ensureContext();
    if (ctx && ctx.state === "suspended") {
      try {
        var p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
  }

  /* Wake the effect graph on the first gesture too, so the very first pad or
     pour is heard even though the recorded score starts independently. */
  if (typeof document !== "undefined") {
    ["pointerdown", "keydown", "touchstart"].forEach(function (evt) {
      document.addEventListener(evt, wake, { capture: true, passive: true });
    });
  }

  /* ---- small sound primitives ------------------------------------------- */

  function tone(o) {
    if (!ctx) return;
    var t = o.t == null ? now() : o.t;
    var freq = o.freq;
    if (!freq) return;
    var osc = ctx.createOscillator();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(24, o.to), t + (o.glide || o.dur || 0.3));
    if (o.detune) osc.detune.value = o.detune;
    var g = ctx.createGain();
    var vol = o.vol == null ? 0.08 : o.vol;
    var atk = Math.max(0.004, o.attack == null ? 0.012 : o.attack);
    var dur = Math.max(0.03, o.dur == null ? 0.4 : o.dur);
    var rel = o.release == null ? 0.25 : o.release;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    if (o.lp) {
      var f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = o.lp;
      f.Q.value = o.q == null ? 0.8 : o.q;
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    if (o.pan && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = clamp(o.pan, -1, 1);
      g.connect(p);
      p.connect(fxBus);
    } else g.connect(fxBus);
    osc.start(t);
    osc.stop(t + dur + rel + 0.06);
  }

  function noise(o) {
    if (!ctx || !noiseBuf) return;
    var t = o.t == null ? now() : o.t;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var g = ctx.createGain();
    var vol = o.vol == null ? 0.06 : o.vol;
    var atk = Math.max(0.003, o.attack == null ? 0.008 : o.attack);
    var dur = Math.max(0.03, o.dur == null ? 0.2 : o.dur);
    var rel = o.release == null ? 0.18 : o.release;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    var node = src;
    if (o.bp) {
      var f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(o.bp[0], t);
      if (o.bp[1]) f.frequency.exponentialRampToValueAtTime(o.bp[1], t + dur);
      f.Q.value = o.q == null ? 1.1 : o.q;
      node.connect(f);
      node = f;
    } else {
      if (o.hp) {
        var h = ctx.createBiquadFilter();
        h.type = "highpass"; h.frequency.value = o.hp;
        node.connect(h); node = h;
      }
      if (o.lp) {
        var l = ctx.createBiquadFilter();
        l.type = "lowpass"; l.frequency.value = o.lp;
        node.connect(l); node = l;
      }
    }
    node.connect(g);
    if (o.pan && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = clamp(o.pan, -1, 1);
      g.connect(p); p.connect(fxBus);
    } else g.connect(fxBus);
    src.start(t, Math.random() * 1.4);
    src.stop(t + dur + rel + 0.08);
  }

  function drum(kind, t, vol, pan) {
    if (kind === "low") {
      tone({ t: t, freq: 112, to: 46, type: "sine", dur: 0.2, release: 0.2, vol: vol || 0.22, attack: 0.004, pan: pan });
      noise({ t: t, dur: 0.035, vol: 0.045, hp: 180, lp: 900, attack: 0.002, pan: pan });
    } else if (kind === "mid") {
      tone({ t: t, freq: 180, to: 94, type: "sine", dur: 0.12, release: 0.12, vol: (vol || 0.22) * 0.72, attack: 0.004, pan: pan });
      noise({ t: t, dur: 0.03, vol: 0.04, bp: [700, 1100], q: 1.8, attack: 0.002, pan: pan });
    } else if (kind === "high") {
      tone({ t: t, freq: 265, to: 176, type: "triangle", dur: 0.07, release: 0.1, vol: (vol || 0.22) * 0.46, attack: 0.003, pan: pan });
      noise({ t: t, dur: 0.025, vol: 0.035, bp: [1500, 2100], q: 2.2, attack: 0.002, pan: pan });
    } else if (kind === "shaker") {
      noise({ t: t, dur: 0.045, vol: 0.026, hp: 5200, lp: 11000, attack: 0.008, pan: pan });
    }
  }

  function pluck(freq, t, vol, dur, kind, pan) {
    kind = kind || "celesta";
    if (kind === "celesta") {
      tone({ t: t, freq: freq, type: "sine", dur: dur || 0.7, release: 0.7, vol: vol || 0.075, attack: 0.012, pan: pan });
      tone({ t: t, freq: freq * 2, type: "sine", dur: (dur || 0.7) * 0.5, release: 0.36, vol: (vol || 0.075) * 0.36, attack: 0.01, pan: pan });
      tone({ t: t, freq: freq * 4.02, type: "sine", dur: (dur || 0.7) * 0.2, release: 0.18, vol: (vol || 0.075) * 0.1, attack: 0.008, pan: pan });
    } else {
      tone({ t: t, freq: freq, type: "triangle", dur: dur || 0.48, release: 0.42, vol: vol || 0.08, attack: 0.005, lp: 2400, q: 1.5, pan: pan });
      tone({ t: t, freq: freq * 2, type: "sine", dur: (dur || 0.48) * 0.5, release: 0.26, vol: (vol || 0.08) * 0.38, attack: 0.003, pan: pan });
      tone({ t: t + 0.004, freq: freq * 1.007, type: "triangle", dur: 0.16, release: 0.2, vol: (vol || 0.08) * 0.22, attack: 0.004, pan: pan });
    }
  }

  function chime(freq, t, vol, pan) {
    tone({ t: t, freq: freq, type: "sine", dur: 1.05, release: 1.2, vol: vol || 0.065, attack: 0.006, pan: pan });
    tone({ t: t, freq: freq * 2.01, type: "sine", dur: 0.65, release: 0.7, vol: (vol || 0.065) * 0.34, attack: 0.005, pan: pan });
    tone({ t: t, freq: freq * 3.02, type: "sine", dur: 0.35, release: 0.4, vol: (vol || 0.065) * 0.14, attack: 0.004, pan: pan });
  }

  /* ---- designed interactions -------------------------------------------- */

  function fx(name, opts) {
    if (!supported) return;
    ensureContext();
    if (ctx && ctx.state === "suspended") wake();
    opts = opts || {};
    var t = now() + 0.01;
    if (name === "select") {
      chime(opts.freq || 880.0, t, 0.045, 0.1);
      pluck((opts.freq || 880.0) * 0.5, t + 0.05, 0.04, 0.45, "celesta", -0.1);
    } else if (name === "cast") {
      noise({ t: t, dur: 0.5, vol: 0.085, bp: [380, 2800], q: 1.4, attack: 0.1, release: 0.2 });
      tone({ t: t + 0.09, freq: 420, to: 1470, type: "sine", dur: 0.42, release: 0.2, vol: 0.03, attack: 0.08 });
      pluck(523.25, t + 0.16, 0.04, 0.3, "celesta", 0.25);
    } else if (name === "hit") {
      chime(880.0, t, 0.09, 0);
      chime(1318.51, t + 0.07, 0.055, 0.2);
      tone({ t: t, freq: 130, to: 62, type: "sine", dur: 0.3, release: 0.3, vol: 0.16, attack: 0.006 });
      noise({ t: t, dur: 0.18, vol: 0.03, hp: 2500, attack: 0.005, release: 0.2 });
    } else if (name === "stamp") {
      tone({ t: t, freq: 460, to: 280, type: "triangle", dur: 0.06, release: 0.09, vol: 0.11, attack: 0.003 });
      noise({ t: t, dur: 0.03, vol: 0.045, bp: [900, 1400], q: 1.8, attack: 0.002 });
    } else if (name === "drum-low") {
      drum("low", t, 0.24, 0); drum("low", t, 0.24, 0);
    } else if (name === "drum-mid") {
      drum("mid", t, 0.24, 0.2);
    } else if (name === "drum-high") {
      drum("high", t, 0.26, -0.2);
    } else if (name === "shaker") {
      drum("shaker", t, 0.14, 0.1); drum("shaker", t + 0.07, 0.14, -0.1);
    } else if (name === "pour") {
      noise({ t: t, dur: 0.75, vol: 0.055, bp: [700, 1700], q: 2.2, attack: 0.12, release: 0.3 });
      tone({ t: t + 0.15, freq: 240, to: 360, type: "sine", dur: 0.22, release: 0.12, vol: 0.025, attack: 0.05 });
      tone({ t: t + 0.42, freq: 310, to: 470, type: "sine", dur: 0.18, release: 0.1, vol: 0.022, attack: 0.04 });
      chime(1046.5, t + 0.72, 0.035, 0.15);
    } else if (name === "clink") {
      chime(1567.98, t, 0.032, opts.pan || 0.2);
    } else if (name === "bell") {
      chime(392.0, t, 0.07, -0.15);
      chime(293.66, t + 0.35, 0.04, 0.2);
    } else if (name === "weather") {
      noise({ t: t, dur: 0.7, vol: 0.055, bp: [500, 2600], q: 1.0, attack: 0.22, release: 0.35 });
    } else if (name === "chime") {
      chime(opts.freq || 1174.66, t, 0.04, opts.pan || 0);
    }
  }

  function init(opts) {
    opts = opts || {};
    if (opts.theme) currentTheme = opts.theme;
  }

  window.MoonlitSound = {
    init: init,
    fx: fx,
    // Kept for old call sites: the score is not optional, so these are no-ops.
    enable: function () { wake(); return true; },
    disable: function () {},
    toggle: function () { wake(); return true; },
    setTheme: function (theme) { if (theme) currentTheme = theme; },
    isEnabled: function () { return true; },
    getState: function () {
      return { supported: supported, enabled: true, theme: currentTheme, context: ctx ? ctx.state : "none", effects: true };
    },
    themes: ["moon", "burundi", "india", "dubai", "london", "ethiopia"]
  };
})();
