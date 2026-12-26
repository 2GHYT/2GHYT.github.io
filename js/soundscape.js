/* ==========================================================================
   The Moonlit Route — original generative soundscapes
   window.MoonlitSound. No audio files, no network, no autoplay.
   Six small scores are synthesised in the browser: moon, Burundi, India,
   Dubai, London and Ethiopia. These are original impressions — not recordings
   or claims of authentic traditional performance.
   ========================================================================== */
(function () {
  "use strict";

  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var master = null;
  var music = null;
  var fxBus = null;
  var delay = null;
  var noiseBuf = null;
  var amb = null;
  var timer = null;
  var nextTime = 0;
  var step = 0;
  var generation = 0;
  var enabled = false;
  var inited = false;
  var supported = !!AC;
  var currentTheme = "moon";
  var STORAGE = "moonlit-sound";
  var unlockBound = false;

  var THEMES = {
    moon: { bpm: 54, label: "Moon theme" },
    burundi: { bpm: 100, label: "Burundi — Ingoma pulse" },
    india: { bpm: 78, label: "India — Monsoon wavelength" },
    dubai: { bpm: 82, label: "Dubai — Creek at dusk" },
    london: { bpm: 72, label: "London — Night rain" },
    ethiopia: { bpm: 88, label: "Ethiopia — Highland dawn" }
  };

  function storageGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function savePref(v) {
    try { localStorage.setItem(STORAGE, v); } catch (e) {}
  }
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
      master.gain.value = 0.0001;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 20;
      comp.ratio.value = 4;
      comp.attack.value = 0.01;
      comp.release.value = 0.3;
      master.connect(comp);
      comp.connect(ctx.destination);

      music = ctx.createGain();
      music.gain.value = 1;
      music.connect(master);
      fxBus = ctx.createGain();
      fxBus.gain.value = 0.95;
      fxBus.connect(master);

      // A small, soft space: one delay with damped feedback, kept quiet.
      delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.36;
      var feedback = ctx.createGain();
      feedback.gain.value = 0.22;
      var wet = ctx.createGain();
      wet.gain.value = 0.16;
      var damp = ctx.createBiquadFilter();
      damp.type = "lowpass";
      damp.frequency.value = 1900;
      music.connect(delay);
      delay.connect(damp);
      damp.connect(feedback);
      feedback.connect(delay);
      damp.connect(wet);
      wet.connect(master);
      noiseBuf = makeNoise();
      ctx.addEventListener("statechange", function () {
        if (ctx.state === "running" && enabled && !timer) startLoop();
      });
    } catch (e) {
      supported = false;
      ctx = null;
    }
    return ctx;
  }

  /* ---- small sound primitives ------------------------------------------- */

  function tone(o) {
    if (!ctx || !enabled) return;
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
    var dest = o.bus === "fx" ? fxBus : music;
    if (o.pan && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = clamp(o.pan, -1, 1);
      g.connect(p);
      p.connect(dest);
    } else g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + rel + 0.06);
  }

  function noise(o) {
    if (!ctx || !enabled || !noiseBuf) return;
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
    var dest = o.bus === "fx" ? fxBus : music;
    if (o.pan && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = clamp(o.pan, -1, 1);
      g.connect(p); p.connect(dest);
    } else g.connect(dest);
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
    } else if (kind === "rim") {
      tone({ t: t, freq: 410, type: "triangle", dur: 0.03, release: 0.06, vol: 0.045, attack: 0.002, pan: pan });
      noise({ t: t, dur: 0.018, vol: 0.03, bp: [2200, 2600], q: 2.5, attack: 0.002, pan: pan });
    } else if (kind === "dum") {
      tone({ t: t, freq: 96, to: 50, type: "sine", dur: 0.22, release: 0.2, vol: vol || 0.18, attack: 0.005, pan: pan });
      noise({ t: t, dur: 0.04, vol: 0.032, lp: 800, attack: 0.004, pan: pan });
    } else if (kind === "tek") {
      tone({ t: t, freq: 520, to: 340, type: "sine", dur: 0.055, release: 0.1, vol: (vol || 0.16) * 0.8, attack: 0.003, pan: pan });
      noise({ t: t, dur: 0.025, vol: 0.036, bp: [2100, 2800], q: 2, attack: 0.002, pan: pan });
    } else if (kind === "clap") {
      noise({ t: t, dur: 0.055, vol: 0.05, bp: [1000, 1700], q: 1.2, attack: 0.002, pan: pan });
      noise({ t: t + 0.055, dur: 0.045, vol: 0.03, bp: [1200, 2000], q: 1.2, attack: 0.002, pan: pan });
    }
  }

  function pluck(freq, t, vol, dur, kind, pan) {
    kind = kind || "sitar";
    if (kind === "inanga" || kind === "krar") {
      tone({ t: t, freq: freq, type: "triangle", dur: dur || 0.42, release: 0.38, vol: vol || 0.085, attack: 0.004, lp: 2100, pan: pan });
      tone({ t: t, freq: freq * 2, type: "sine", dur: (dur || 0.42) * 0.55, release: 0.25, vol: (vol || 0.085) * 0.3, attack: 0.003, pan: pan });
      if (kind === "krar") tone({ t: t + 0.012, freq: freq * 1.004, type: "sawtooth", dur: (dur || 0.42) * 0.35, release: 0.2, vol: (vol || 0.085) * 0.16, attack: 0.004, lp: 1500, pan: pan });
    } else if (kind === "oud") {
      tone({ t: t, freq: freq, type: "sawtooth", dur: dur || 0.46, release: 0.38, vol: vol || 0.075, attack: 0.005, lp: 1200, q: 1.6, pan: pan });
      tone({ t: t, freq: freq * 2.001, type: "triangle", dur: (dur || 0.46) * 0.5, release: 0.22, vol: (vol || 0.075) * 0.34, attack: 0.004, pan: pan });
    } else if (kind === "piano") {
      tone({ t: t, freq: freq, type: "triangle", dur: dur || 0.8, release: 0.65, vol: vol || 0.085, attack: 0.009, pan: pan });
      tone({ t: t, freq: freq * 2, type: "sine", dur: (dur || 0.8) * 0.42, release: 0.34, vol: (vol || 0.085) * 0.3, attack: 0.005, pan: pan });
      tone({ t: t, freq: freq * 3.01, type: "sine", dur: (dur || 0.8) * 0.22, release: 0.22, vol: (vol || 0.085) * 0.13, attack: 0.004, pan: pan });
    } else if (kind === "celesta") {
      tone({ t: t, freq: freq, type: "sine", dur: dur || 0.7, release: 0.7, vol: vol || 0.075, attack: 0.012, pan: pan });
      tone({ t: t, freq: freq * 2, type: "sine", dur: (dur || 0.7) * 0.5, release: 0.36, vol: (vol || 0.075) * 0.36, attack: 0.01, pan: pan });
      tone({ t: t, freq: freq * 4.02, type: "sine", dur: (dur || 0.7) * 0.2, release: 0.18, vol: (vol || 0.075) * 0.1, attack: 0.008, pan: pan });
    } else {
      // sitar / tanpura-like
      tone({ t: t, freq: freq, type: "triangle", dur: dur || 0.48, release: 0.42, vol: vol || 0.08, attack: 0.005, lp: 2400, q: 1.5, pan: pan });
      tone({ t: t, freq: freq * 2, type: "sine", dur: (dur || 0.48) * 0.5, release: 0.26, vol: (vol || 0.08) * 0.38, attack: 0.003, pan: pan });
      tone({ t: t + 0.004, freq: freq * 1.007, type: "triangle", dur: 0.16, release: 0.2, vol: (vol || 0.08) * 0.22, attack: 0.004, pan: pan });
    }
  }

  function pad(freqs, t, dur, vol, type) {
    freqs.forEach(function (f, i) {
      tone({ t: t, freq: f, type: type || "sine", dur: dur, release: 1.1, vol: vol || 0.03, attack: 0.85, pan: i % 2 ? 0.28 : -0.28 });
      tone({ t: t, freq: f * 1.002, type: "triangle", dur: dur, release: 1.1, vol: (vol || 0.03) * 0.28, attack: 1.0, pan: i % 2 ? -0.24 : 0.24 });
    });
  }

  function chime(freq, t, vol, pan) {
    tone({ t: t, freq: freq, type: "sine", dur: 1.05, release: 1.2, vol: vol || 0.065, attack: 0.006, pan: pan });
    tone({ t: t, freq: freq * 2.01, type: "sine", dur: 0.65, release: 0.7, vol: (vol || 0.065) * 0.34, attack: 0.005, pan: pan });
    tone({ t: t, freq: freq * 3.02, type: "sine", dur: 0.35, release: 0.4, vol: (vol || 0.065) * 0.14, attack: 0.004, pan: pan });
  }

  /* ---- ambience --------------------------------------------------------- */

  function addNoiseBed(o) {
    if (!ctx || !noiseBuf) return;
    var t = now();
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    var g = ctx.createGain();
    g.gain.value = 0.0001;
    var node = src;
    if (o.hp) { var h = ctx.createBiquadFilter(); h.type = "highpass"; h.frequency.value = o.hp; node.connect(h); node = h; }
    if (o.lp) { var l = ctx.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = o.lp; l.Q.value = o.q || 0.7; node.connect(l); node = l; }
    node.connect(g);
    g.connect(master);
    src.start(t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol || 0.02), t + (o.fade || 1.2));
    amb.push({ src: src, gain: g });
  }

  function startAmbience(theme) {
    stopAmbience(0.8);
    if (!ctx) return;
    amb = [];
    if (theme === "london") {
      addNoiseBed({ hp: 950, lp: 4200, vol: 0.034, q: 0.6, fade: 1.2 });   // rain sheet
      addNoiseBed({ lp: 150, vol: 0.042, fade: 1.2 });                      // distant tube / city rumble
      addNoiseBed({ hp: 5200, lp: 9000, vol: 0.006, fade: 1.6 });           // high rain hiss
    } else if (theme === "dubai") {
      addNoiseBed({ lp: 420, vol: 0.026, fade: 1.6 });                      // warm wind
      addNoiseBed({ bp: [900, 1400], q: 0.8, vol: 0.008, fade: 1.6 });      // airy hush
    } else if (theme === "ethiopia") {
      addNoiseBed({ lp: 560, vol: 0.02, fade: 1.8 });                       // highland wind
    } else if (theme === "burundi") {
      addNoiseBed({ lp: 360, vol: 0.024, fade: 1.8 });                      // lake night air
      addNoiseBed({ hp: 2600, lp: 6000, vol: 0.004, fade: 2.0 });           // water shimmer
    } else if (theme === "india") {
      addNoiseBed({ lp: 300, vol: 0.022, fade: 1.6 });                      // warm dusk
      addNoiseBed({ bp: [1100, 1500], q: 0.9, vol: 0.007, fade: 2.0 });     // distant market air
    } else if (theme === "moon") {
      addNoiseBed({ lp: 260, vol: 0.022, fade: 1.8 });                      // space air
    }
  }

  function stopAmbience(seconds) {
    if (!amb) return;
    var t = now();
    amb.forEach(function (a) {
      try {
        a.gain.gain.cancelScheduledValues(t);
        a.gain.gain.setValueAtTime(Math.max(0.0001, a.gain.gain.value), t);
        a.gain.gain.exponentialRampToValueAtTime(0.0001, t + (seconds || 0.6));
        a.src.stop(t + (seconds || 0.6) + 0.1);
      } catch (e) {}
    });
    amb = [];
  }

  /* ---- the six scores ---------------------------------------------------- */

  function scheduleStep(theme, s, t, stepDur) {
    if (theme === "moon") {
      var m = [587.33, 739.99, 880.0, 659.25, 739.99, 880.0, 987.77, 880.0];
      if (s === 0) {
        pad([146.83, 220.0, 369.99, 440.0], t, 2.6, 0.036);
        tone({ t: t, freq: 73.42, type: "sine", dur: 2.8, release: 1.2, vol: 0.08, attack: 0.4 });
      }
      if (s % 2 === 0) pluck(m[(s / 2) % m.length], t, 0.06, 0.55, "celesta", s % 4 === 0 ? -0.22 : 0.22);
      if (s === 7 || s === 15) chime(s === 7 ? 1174.66 : 1479.98, t, 0.024, s === 7 ? 0.4 : -0.4);
      if (s === 12) pluck(440.0, t + stepDur * 0.5, 0.045, 0.6, "celesta", -0.2);
    } else if (theme === "burundi") {
      var scaleB = [293.66, 349.23, 392.0, 440.0, 523.25];
      var seqB = [0, 2, 3, 4, 3, 2, 4, 3, 1, 2, 4, 3, 2, 4, 3, 2];
      if (s === 0) pad([146.83, 220.0, 293.66], t, 2.3, 0.03);
      if (s === 0 || s === 6 || s === 8 || s === 14) drum("low", t, 0.2, -0.16);
      if (s === 3 || s === 5 || s === 10 || s === 12) drum("mid", t, 0.15, 0.18);
      if (s === 2 || s === 7 || s === 11 || s === 15) drum("rim", t, 0.09, 0.34);
      if (s % 2 === 1) drum("shaker", t, 0.05, -0.3);
      if (s % 2 === 0) pluck(scaleB[seqB[s]], t, 0.07, 0.34, "inanga", s % 4 === 0 ? -0.28 : 0.25);
      if (s === 1 || s === 9) pluck(scaleB[(seqB[s] + 2) % 5] * 2, t, 0.035, 0.28, "inanga", 0.12);
    } else if (theme === "india") {
      var scaleI = [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66];
      var seqI = [0, 2, 4, 5, 4, 2, 1, 3, 4, 5, 6, 4, 2, 1, 0, -1];
      if (s === 0) {
        tone({ t: t, freq: 130.81, type: "triangle", dur: 3.2, release: 1.2, vol: 0.075, attack: 0.25, lp: 800 });
        tone({ t: t, freq: 196.0, type: "sine", dur: 3.2, release: 1.2, vol: 0.045, attack: 0.35 });
        pad([261.63, 329.63], t, 2.8, 0.022);
      }
      if (s % 2 === 1) pluck(scaleI[seqI[s]], t, 0.07, 0.42, "sitar", s % 4 === 1 ? -0.2 : 0.2);
      if (s === 0 || s === 6 || s === 8 || s === 14) drum("dum", t, 0.17, -0.12);
      if (s === 3 || s === 4 || s === 11 || s === 12 || s === 15) drum("tek", t, 0.095, 0.24);
      if (s === 7) tone({ t: t, freq: 659.25, type: "sine", dur: 0.9, release: 0.9, vol: 0.03, attack: 0.18, pan: 0.15 });
      if (s === 13) tone({ t: t, freq: 783.99, type: "sine", dur: 0.8, release: 0.8, vol: 0.024, attack: 0.15, pan: -0.12 });
      if (s === 5 || s === 13) noise({ t: t, dur: 0.025, vol: 0.016, hp: 4200, pan: 0.3 });
    } else if (theme === "dubai") {
      var scaleD = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25];
      var seqD = [0, 2, 3, 4, 3, 1, 0, 2, 4, 5, 4, 3, 2, 1, 0, 3];
      if (s === 0) pad([146.83, 220.0, 293.66], t, 2.6, 0.028);
      if (s === 0 || s === 8 || s === 14) drum("dum", t, 0.16, -0.14);
      if (s === 4 || s === 6 || s === 12) drum("tek", t, 0.1, 0.25);
      if (s === 2 || s === 10) drum("clap", t, 0.055, 0.2);
      if (s === 0 || s === 2 || s === 5 || s === 8 || s === 11 || s === 14) pluck(scaleD[seqD[s]], t, 0.075, 0.5, "oud", s % 4 === 0 ? -0.25 : 0.22);
      if (s === 3 || s === 9) pluck(scaleD[(seqD[s] + 4) % 7] * 2, t, 0.028, 0.32, "oud", 0.1);
      if (s % 4 === 0) tone({ t: t, freq: 392.0, type: "sine", dur: 0.8, release: 0.9, vol: 0.034, attack: 0.12, pan: 0.25 });
    } else if (theme === "london") {
      var scaleL = [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63];
      var seqL = [0, 2, 4, 2, 3, 4, 5, 3, 0, 2, 4, 6, 5, 4, 3, 2];
      if (s === 0) {
        pad([130.81, 196.0, 261.63], t, 2.8, 0.036);
        tone({ t: t, freq: 65.41, type: "sine", dur: 2.8, release: 1.0, vol: 0.07, attack: 0.35 });
      }
      if (s % 2 === 0) pluck(scaleL[seqL[s]], t, 0.04, 0.9, "piano", s % 4 === 0 ? -0.24 : 0.24);
      if (s === 6 || s === 14) pluck(scaleL[seqL[s]] * 2, t, 0.025, 0.6, "piano", 0.3);
      if (s === 0 && (step % 32 === 0)) {
        chime(196.0, t, 0.035, -0.22);
        tone({ t: t, freq: 196.0 * 2.02, type: "sine", dur: 1.4, release: 1.5, vol: 0.018, attack: 0.008, pan: 0.22 });
      }
      if (s === 4 || s === 12) {
        noise({ t: t, dur: 0.08, vol: 0.016, bp: [300, 500], q: 1.0, attack: 0.02, pan: 0.3 });
      }
      if (s === 9) noise({ t: t, dur: 0.12, vol: 0.012, bp: [1200, 2200], q: 0.9, attack: 0.05, pan: -0.3 });
    } else if (theme === "ethiopia") {
      var scaleE = [329.63, 392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0];
      var seqE = [0, 2, 1, 3, 2, 4, 3, 2, 1, 3, 2, 0, 2, 4, 3, 2];
      if (s === 0) {
        pad([164.81, 246.94, 329.63], t, 2.6, 0.026);
        tone({ t: t, freq: 82.41, type: "sine", dur: 2.6, release: 1.0, vol: 0.065, attack: 0.35 });
      }
      if (s === 0 || s === 3 || s === 8 || s === 11) drum("low", t, 0.16, -0.18);
      if (s === 4 || s === 6 || s === 10 || s === 14) drum("rim", t, 0.07, 0.3);
      if (s % 2 === 0) pluck(scaleE[seqE[s]], t, 0.068, 0.48, "krar", s % 4 === 0 ? -0.22 : 0.24);
      if (s === 0 || s === 8) tone({ t: t, freq: scaleE[s === 0 ? 0 : 3], to: scaleE[s === 0 ? 1 : 2], type: "sawtooth", dur: 1.25, release: 0.55, vol: 0.026, attack: 0.22, lp: 900, q: 1.2, pan: 0.12 });
      if (s === 5 || s === 13) chime(scaleE[4] * 2, t, 0.018, 0.3);
      if (s === 7) noise({ t: t, dur: 0.7, vol: 0.018, bp: [780, 1100], q: 1.6, attack: 0.2, pan: -0.2 });
    }
  }

  function stopLoop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function startLoop() {
    if (!ctx || !enabled) return;
    stopLoop();
    var gen = generation;
    step = 0;
    nextTime = ctx.currentTime + 0.08;
    startAmbience(currentTheme);
    timer = setInterval(function () {
      if (!ctx || !enabled || gen !== generation) return;
      if (ctx.state !== "running") return;
      var bpm = (THEMES[currentTheme] || THEMES.moon).bpm;
      var stepDur = 60 / bpm / 4;
      var guard = 0;
      while (nextTime < ctx.currentTime + 0.32 && guard < 12) {
        scheduleStep(currentTheme, step % 16, nextTime, stepDur);
        nextTime += stepDur;
        step += 1;
        guard += 1;
      }
    }, 90);
  }

  function startTheme(theme) {
    currentTheme = THEMES[theme] ? theme : "moon";
    if (!ctx || !enabled) return;
    generation += 1;
    stopLoop();
    stopAmbience(0.45);
    var t = ctx.currentTime;
    try {
      music.gain.cancelScheduledValues(t);
      music.gain.setValueAtTime(Math.max(0.0001, music.gain.value), t);
      music.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      music.gain.exponentialRampToValueAtTime(1, t + 0.65);
    } catch (e) {}
    if (ctx.state === "running") startLoop();
  }

  /* ---- public control --------------------------------------------------- */

  function dispatch() {
    try {
      document.dispatchEvent(new CustomEvent("moonlit:sound", {
        detail: { enabled: enabled, theme: currentTheme, supported: supported, context: ctx ? ctx.state : "none" }
      }));
    } catch (e) {}
  }

  function unlockLater() {
    if (unlockBound) return;
    unlockBound = true;
    function unlock() {
      if (!ctx) return;
      if (enabled && ctx.state === "suspended") {
        var p = ctx.resume();
        if (p && p.then) p.then(function () { if (enabled && !timer) startLoop(); dispatch(); });
      }
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
    }
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
  }

  function enable(opts) {
    if (!supported) { dispatch(); return false; }
    ensureContext();
    if (!ctx) { dispatch(); return false; }
    enabled = true;
    savePref("on");
    var t = ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
      master.gain.exponentialRampToValueAtTime(0.82, t + 0.6);
    } catch (e) {}
    var after = function () {
      if (enabled && !timer) startLoop();
      dispatch();
    };
    if (ctx.state === "suspended") {
      unlockLater();
      var p = ctx.resume();
      if (p && p.then) p.then(after).catch(function () { dispatch(); });
      else dispatch();
    } else {
      if (!timer) startLoop();
      dispatch();
    }
    return true;
  }

  function disable(opts) {
    enabled = false;
    if (!opts || opts.persist !== false) savePref("off");
    stopLoop();
    if (ctx) {
      var t = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
        master.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      } catch (e) {}
      stopAmbience(0.45);
    }
    dispatch();
  }

  function toggle() {
    if (enabled) disable();
    else enable();
    return enabled;
  }

  function setTheme(theme) {
    if (!THEMES[theme]) return;
    if (theme === currentTheme) { dispatch(); return; }
    currentTheme = theme;
    if (enabled) startTheme(theme);
    dispatch();
  }

  /* ---- short sound effects for the worlds ------------------------------- */

  function fx(name, opts) {
    if (!ctx || !enabled || ctx.state !== "running") return;
    opts = opts || {};
    var t = now() + 0.01;
    if (name === "select") {
      chime(opts.freq || 880.0, t, 0.045, 0.1);
      pluck((opts.freq || 880.0) * 0.5, t + 0.05, 0.04, 0.45, "celesta", -0.1);
    } else if (name === "cast") {
      noise({ t: t, dur: 0.5, vol: 0.085, bp: [380, 2800], q: 1.4, attack: 0.1, release: 0.2, bus: "fx" });
      tone({ t: t + 0.09, freq: 420, to: 1470, type: "sine", dur: 0.42, release: 0.2, vol: 0.03, attack: 0.08, bus: "fx" });
      pluck(523.25, t + 0.16, 0.04, 0.3, "celesta", 0.25);
    } else if (name === "hit") {
      chime(880.0, t, 0.09, 0);
      chime(1318.51, t + 0.07, 0.055, 0.2);
      tone({ t: t, freq: 130, to: 62, type: "sine", dur: 0.3, release: 0.3, vol: 0.16, attack: 0.006, bus: "fx" });
      noise({ t: t, dur: 0.18, vol: 0.03, hp: 2500, attack: 0.005, release: 0.2, bus: "fx" });
    } else if (name === "stamp") {
      tone({ t: t, freq: 460, to: 280, type: "triangle", dur: 0.06, release: 0.09, vol: 0.11, attack: 0.003, bus: "fx" });
      noise({ t: t, dur: 0.03, vol: 0.045, bp: [900, 1400], q: 1.8, attack: 0.002, bus: "fx" });
    } else if (name === "drum-low") {
      drum("low", t, 0.24, 0); drum("low", t, 0.24, 0);
    } else if (name === "drum-mid") {
      drum("mid", t, 0.24, 0.2);
    } else if (name === "drum-high") {
      drum("high", t, 0.26, -0.2);
    } else if (name === "shaker") {
      drum("shaker", t, 0.14, 0.1); drum("shaker", t + 0.07, 0.14, -0.1);
    } else if (name === "pour") {
      noise({ t: t, dur: 0.75, vol: 0.055, bp: [700, 1700], q: 2.2, attack: 0.12, release: 0.3, bus: "fx" });
      tone({ t: t + 0.15, freq: 240, to: 360, type: "sine", dur: 0.22, release: 0.12, vol: 0.025, attack: 0.05, bus: "fx" });
      tone({ t: t + 0.42, freq: 310, to: 470, type: "sine", dur: 0.18, release: 0.1, vol: 0.022, attack: 0.04, bus: "fx" });
      chime(1046.5, t + 0.72, 0.035, 0.15);
    } else if (name === "clink") {
      chime(1567.98, t, 0.032, opts.pan || 0.2);
    } else if (name === "bell") {
      chime(392.0, t, 0.07, -0.15);
      chime(293.66, t + 0.35, 0.04, 0.2);
    } else if (name === "weather") {
      noise({ t: t, dur: 0.7, vol: 0.055, bp: [500, 2600], q: 1.0, attack: 0.22, release: 0.35, bus: "fx" });
    } else if (name === "chime") {
      chime(opts.freq || 1174.66, t, 0.04, opts.pan || 0);
    }
  }

  function init(opts) {
    opts = opts || {};
    if (opts.theme && THEMES[opts.theme]) currentTheme = opts.theme;
    if (inited) { dispatch(); return; }
    inited = true;
    if (!supported) { dispatch(); return; }
    var pref = storageGet(STORAGE);
    if (pref === "on") {
      enabled = true;
      ensureContext();
      if (ctx) {
        var t = ctx.currentTime;
        try {
          master.gain.setValueAtTime(0.0001, t);
          master.gain.exponentialRampToValueAtTime(0.82, t + 0.7);
        } catch (e) {}
        var p = ctx.state === "suspended" ? ctx.resume() : null;
        if (p && p.then) p.then(function () { if (enabled && !timer) startLoop(); dispatch(); }).catch(function () { unlockLater(); dispatch(); });
        else if (ctx.state === "running") startLoop();
        else unlockLater();
      }
      dispatch();
    } else {
      enabled = false;
      dispatch();
    }
    // Keep the score light: pause note scheduling and ambience while the tab
    // is hidden, then pick the loop up again when the visitor returns.
    if (!window.__moonlitVisibilityBound) {
      window.__moonlitVisibilityBound = true;
      document.addEventListener("visibilitychange", function () {
        if (!ctx) return;
        if (document.hidden) {
          stopLoop();
          stopAmbience(0.3);
        } else if (enabled) {
          if (ctx.state === "suspended") {
            var pr = ctx.resume();
            if (pr && pr.then) pr.then(function () { if (enabled && !timer) startLoop(); });
          } else if (!timer) {
            startLoop();
          }
        }
      });
    }
  }

  window.MoonlitSound = {
    init: init,
    enable: enable,
    disable: disable,
    toggle: toggle,
    setTheme: setTheme,
    fx: fx,
    isEnabled: function () { return enabled; },
    getState: function () {
      return {
        supported: supported,
        enabled: enabled,
        theme: currentTheme,
        context: ctx ? ctx.state : "none",
        step: step,
        running: !!timer
      };
    },
    themes: Object.keys(THEMES),
    storageKey: STORAGE
  };
})();
