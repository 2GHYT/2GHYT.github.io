/* ==========================================================================
   The Moonlit Route — world page interactions
   Place explorer (accessible tabs), the ingoma pads, Sanganeri block-print
   wall, three-cup gahwa / buna ritual and London weather. No dependencies.
   ========================================================================== */
(function () {
  "use strict";

  var body = document.body;
  var sound = window.MoonlitSound || null;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function fx(name) { if (sound && sound.isEnabled()) sound.fx(name); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  /* ----------------------------------------------------------------------
     Place explorer
     ---------------------------------------------------------------------- */
  function initPlaces() {
    var tabs = $$("[data-place-tab]");
    var panels = $$("[data-place-panel]");
    if (!tabs.length) return;

    function setPlace(id, focusTab) {
      if (!tabs.some(function (t) { return t.getAttribute("data-place-tab") === id; })) return;
      body.setAttribute("data-place", id);
      tabs.forEach(function (tab) {
        var on = tab.getAttribute("data-place-tab") === id;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.setAttribute("tabindex", on ? "0" : "-1");
        if (on && focusTab) { try { tab.focus(); } catch (e) {} }
      });
      panels.forEach(function (panel) {
        var on = panel.getAttribute("data-place-panel") === id;
        panel.hidden = !on;
        panel.classList.toggle("is-active", on);
        if (on) {
          // Retrigger the small entrance so the change feels like stepping through.
          panel.style.animation = "none";
          void panel.offsetWidth;
          panel.style.animation = "";
        }
      });
      $$("[data-scene-place]").forEach(function (scene) {
        scene.classList.toggle("is-current", scene.getAttribute("data-scene-place") === id);
      });
      // Real photographic scenes follow the same place switch (India swaps
      // Delhi and Jaipur; the other worlds keep their single hero photo).
      $$("[data-real-scene]").forEach(function (scene) {
        var key = scene.getAttribute("data-real-scene");
        scene.classList.toggle("is-current", key === id || key === "all");
      });
      var placeName = $("[data-place-current]");
      if (placeName) {
        var active = tabs.filter(function (t) { return t.getAttribute("data-place-tab") === id; })[0];
        placeName.textContent = active ? active.querySelector(".pt-name").textContent : "";
      }
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        var id = tab.getAttribute("data-place-tab");
        if (body.getAttribute("data-place") !== id) {
          setPlace(id, false);
          fx("select");
        }
      });
      tab.addEventListener("keydown", function (event) {
        var next = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (idx + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        if (next != null) {
          event.preventDefault();
          var id = tabs[next].getAttribute("data-place-tab");
          setPlace(id, true);
          fx("select");
        }
      });
    });

    // Optional deep link: ?place=jaipur or #place-jaipur.
    var params = new URLSearchParams(window.location.search || "");
    var wanted = params.get("place");
    if (wanted && tabs.some(function (t) { return t.getAttribute("data-place-tab") === wanted; })) {
      setPlace(wanted, false);
    } else {
      var current = body.getAttribute("data-place") || tabs[0].getAttribute("data-place-tab");
      setPlace(current, false);
    }
  }

  /* ----------------------------------------------------------------------
     Burundi — ingoma pads
     ---------------------------------------------------------------------- */
  function initDrums() {
    var stage = $("[data-drum-widget]");
    if (!stage) return;
    var pads = $$("[data-drum-pad]", stage);
    var status = $("[data-drum-status]", stage);
    var loopBtn = $("[data-drum-loop]", stage);
    var playing = false;
    var timer = null;
    var step = 0;
    var PATTERN = [
      ["low", "shaker"], null, ["high"], ["mid", "shaker"], null, ["low"],
      ["mid"], ["high", "shaker"], null, ["low"], ["mid", "high"], ["shaker"]
    ];
    var NAMES = { low: "Low drum", mid: "Mid drum", high: "High drum", shaker: "Shaker" };

    function flash(kind) {
      pads.forEach(function (pad) {
        if (pad.getAttribute("data-drum-pad") === kind) {
          pad.classList.remove("is-struck");
          void pad.offsetWidth;
          pad.classList.add("is-struck");
          window.setTimeout(function () { pad.classList.remove("is-struck"); }, 180);
        }
      });
    }
    function strike(kind, auto) {
      flash(kind);
      fx("drum-" + kind);
      if (!auto && status) {
        status.textContent = NAMES[kind] + " sounds. Four voices, one conversation — tap another, or play the 12-pulse pattern.";
      }
    }
    pads.forEach(function (pad) {
      pad.addEventListener("click", function () {
        strike(pad.getAttribute("data-drum-pad"), false);
      });
    });
    function stopLoop(message) {
      playing = false;
      if (timer) window.clearInterval(timer);
      timer = null;
      if (loopBtn) { loopBtn.setAttribute("aria-pressed", "false"); loopBtn.textContent = "Play the 12-pulse pattern"; }
      if (status && message) status.textContent = message;
    }
    function tick() {
      var voices = PATTERN[step % PATTERN.length] || [];
      voices.forEach(function (v) { strike(v, true); });
      step += 1;
    }
    if (loopBtn) {
      loopBtn.setAttribute("aria-pressed", "false");
      loopBtn.addEventListener("click", function () {
        if (playing) { stopLoop("Pattern stopped. The drums wait for you."); return; }
        playing = true;
        step = 0;
        loopBtn.setAttribute("aria-pressed", "true");
        loopBtn.textContent = "Stop the pattern";
        if (status) status.textContent = "An original 12-pulse pattern — low, mid, high and shaker in conversation. Tap along.";
        tick();
        timer = window.setInterval(tick, 150);
      });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && playing) stopLoop("Pattern paused. Press play to continue.");
    });
    window.addEventListener("pagehide", function () { if (timer) window.clearInterval(timer); });
  }

  /* ----------------------------------------------------------------------
     India — Sanganeri block-print wall
     ---------------------------------------------------------------------- */
  function initBlockPrint() {
    var stage = $("[data-print-widget]");
    if (!stage) return;
    var grid = $("[data-print-grid]", stage);
    if (!grid) return;
    var status = $("[data-print-status]", stage);
    var swatches = $$("[data-print-colour]", stage);
    var randomBtn = $("[data-print-random]", stage);
    var clearBtn = $("[data-print-clear]", stage);
    var COLS = 7, ROWS = 4;
    var MOTIFS = ["lotus", "diamond", "leaf", "star"];
    var tone = 0;
    var cells = [];

    function labelFor(r, c, motif) {
      return "Row " + (r + 1) + ", column " + (c + 1) + " — " + (motif ? "stamped with " + MOTIFS[motif - 1] : "empty");
    }
    function draw(cell, motif, r, c) {
      cell.setAttribute("data-motif", motif);
      if (motif) {
        cell.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#pm-' + motif + '"></use></svg>';
        cell.setAttribute("data-tone", cell.getAttribute("data-tone") || String(tone));
      } else {
        cell.innerHTML = "";
        cell.removeAttribute("data-tone");
      }
      cell.setAttribute("aria-label", labelFor(r, c, motif));
    }
    for (var r = 0; r < ROWS; r += 1) {
      for (var c = 0; c < COLS; c += 1) {
        var cell = document.createElement("button");
        cell.type = "button";
        cell.className = "print-cell";
        cell.setAttribute("data-motif", "0");
        cell.setAttribute("data-row", r);
        cell.setAttribute("data-col", c);
        cell.setAttribute("data-tone", String((r + c) % 4));
        cell.setAttribute("aria-label", labelFor(r, c, 0));
        cell.addEventListener("click", function (ev) {
          var b = ev.currentTarget;
          var rr = parseInt(b.getAttribute("data-row"), 10);
          var cc = parseInt(b.getAttribute("data-col"), 10);
          var current = parseInt(b.getAttribute("data-motif"), 10) || 0;
          var next = current >= MOTIFS.length ? 0 : current + 1;
          b.setAttribute("data-tone", String(tone));
          draw(b, next, rr, cc);
          if (next) {
            b.classList.remove("is-stamping");
            void b.offsetWidth;
            b.classList.add("is-stamping");
            window.setTimeout(function () { b.classList.remove("is-stamping"); }, 300);
            fx("stamp");
            if (status) status.textContent = "A " + MOTIFS[next - 1] + " block, pressed by hand. Click again for the next motif; click four times to lift it off.";
          } else if (status) {
            status.textContent = "Lifted off. The paper is yours again — choose a colour and stamp.";
          }
        });
        grid.appendChild(cell);
        cells.push(cell);
      }
    }
    // A composed opening motif so the wall reads like a printed textile at rest.
    var opening = [
      [1, 0, 1], [2, 1, 2], [4, 0, 3], [5, 1, 4], [8, 0, 2], [9, 1, 3],
      [11, 0, 4], [12, 1, 1], [16, 0, 2], [17, 1, 3], [19, 0, 4], [22, 0, 1], [23, 1, 2], [25, 0, 3], [26, 1, 4]
    ];
    opening.forEach(function (o) {
      var cellEl = cells[o[0]];
      cellEl.setAttribute("data-tone", String(o[2]));
      draw(cellEl, o[1], Math.floor(o[0] / COLS), o[0] % COLS);
    });

    swatches.forEach(function (sw) {
      sw.addEventListener("click", function () {
        tone = parseInt(sw.getAttribute("data-print-colour"), 10) || 0;
        swatches.forEach(function (x) { x.setAttribute("aria-pressed", x === sw ? "true" : "false"); });
        if (status) status.textContent = "Ink changed. Now choose a square: " + ["saffron", "rose", "indigo", "neem"][tone] + ".";
      });
    });
    if (randomBtn) {
      randomBtn.addEventListener("click", function () {
        cells.forEach(function (cell, idx) {
          var rr = Math.floor(idx / COLS);
          var cc = idx % COLS;
          var stamp = Math.random() < 0.5;
          cell.setAttribute("data-tone", String((idx + rr + tone) % 4));
          draw(cell, stamp ? 1 + Math.floor(Math.random() * MOTIFS.length) : 0, rr, cc);
        });
        fx("stamp");
        if (status) status.textContent = "A new block-print repeat, laid down in one go. Change a square by hand or print another.";
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        cells.forEach(function (cell, idx) { draw(cell, 0, Math.floor(idx / COLS), idx % COLS); });
        if (status) status.textContent = "The wall is clear. Start with a single buti and see where it leads.";
      });
    }
    if (status) status.textContent = "Sanganeri buti — small block-printed flowers. Tap any square to stamp a motif; pick an ink above.";
  }

  /* ----------------------------------------------------------------------
     Dubai + Ethiopia — three-cup pour rituals
     ---------------------------------------------------------------------- */
  var POUR = {
    ethiopia: {
      idle: "Three cups, no hurry. Press to pour the first.",
      roundIdle: "Abol awaits",
      rounds: ["Abol · the first cup", "Tona · the second cup", "Baraka · the third cup"],
      labels: ["Pour the first cup", "Pour the second cup", "Pour the third cup", "Begin again"],
      after: [
        "Abol — strong and generous. The welcome begins.",
        "Tona — the talk settles in. The second cup is for company.",
        "Baraka — the third cup carries a blessing. Buna tetu!"
      ],
      done: "You have reached baraka. The ceremony closes slowly.",
      reset: "The jebena is warm again. Begin with abol."
    },
    dubai: {
      idle: "Ahlan wa sahlan — welcome. Three small cups, slowly.",
      roundIdle: "The dallah waits",
      rounds: ["Cup one · the welcome", "Cup two · the talk deepens", "Cup three · the cup that lingers"],
      labels: ["Pour the first cup", "Pour the second cup", "Pour the third cup", "Refill the dallah"],
      after: [
        "The first cup is for the guest. Dates are passed; the room warms.",
        "The second cup slows the afternoon down. Cardamom, conversation, no hurry.",
        "The third cup lingers on the tray. The majlis is still open."
      ],
      done: "Three cups poured. The majlis stays open.",
      reset: "The dallah is full again. Ahlan wa sahlan."
    }
  };

  function initPours() {
    $$("[data-pour-widget]").forEach(function (stage) {
      var kind = stage.getAttribute("data-pour-widget");
      var cfg = POUR[kind];
      if (!cfg) return;
      var cups = $$(".pour-cup", stage);
      var btn = $("[data-pour-btn]", stage);
      var status = $("[data-pour-status]", stage);
      var roundEl = $("[data-pour-round]", stage);
      var count = 0;
      var pouring = false;

      function paint() {
        cups.forEach(function (c, i) { c.classList.toggle("is-full", i < count); });
        if (roundEl) roundEl.textContent = count === 0 ? cfg.roundIdle : cfg.rounds[Math.min(count, 3) - 1];
        if (btn) {
          btn.textContent = count >= 3 ? cfg.labels[3] : cfg.labels[count];
          btn.disabled = pouring;
        }
        if (status) {
          status.textContent = count === 0 ? cfg.idle : count >= 3 ? cfg.done : cfg.after[count - 1];
        }
      }

      if (btn) {
        btn.addEventListener("click", function () {
          if (pouring) return;
          if (count >= 3) {
            count = 0;
            if (status) status.textContent = cfg.reset;
            paint();
            return;
          }
          pouring = true;
          stage.classList.remove("is-pouring");
          void stage.offsetWidth;
          stage.classList.add("is-pouring");
          fx("pour");
          window.setTimeout(function () {
            count += 1;
            pouring = false;
            stage.classList.remove("is-pouring");
            if (count === 2) fx("clink");
            paint();
            if (status) status.textContent = cfg.after[count - 1];
          }, 780);
          paint();
        });
      }
      paint();
    });
  }

  /* ----------------------------------------------------------------------
     London — weather switch
     ---------------------------------------------------------------------- */
  var WEATHER = {
    drizzle: "Drizzle. The pavements shine; the city keeps its coat on.",
    downpour: "Downpour. Brollies up, buses full, the Thames taking it all in.",
    clear: "Clearing. A pale gold light finds the wet roofs and everyone looks up."
  };
  function initWeather() {
    var buttons = $$("[data-weather-set]");
    if (!buttons.length) return;
    var status = $("[data-weather-status]");
    function setWeather(w, speak) {
      if (!WEATHER[w]) w = "drizzle";
      body.setAttribute("data-weather", w);
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-weather-set") === w ? "true" : "false"); });
      if (status) status.textContent = WEATHER[w];
      if (speak) fx("weather");
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var w = b.getAttribute("data-weather-set");
        if (body.getAttribute("data-weather") !== w) setWeather(w, true);
      });
    });
    setWeather(body.getAttribute("data-weather") || "drizzle", false);
  }

  /* ----------------------------------------------------------------------
     Real background video — muted, looping, pausable, never competing with
     the score. Reduced motion and offscreen/hidden states use the photo.
     ---------------------------------------------------------------------- */
  function initMedia() {
    var vids = $$(".wh-video");
    if (!vids.length) return;
    var reduced = document.documentElement.classList.contains("reduce-motion");
    var small = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
    var visible = new Map();
    function sync() {
      vids.forEach(function (v) {
        v.muted = true;
        var show = !reduced && !document.hidden && visible.get(v) !== false && !(small && small.matches);
        if (show) {
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          try { v.pause(); } catch (e) {}
        }
      });
    }
    vids.forEach(function (v) { visible.set(v, true); });
    vids.forEach(function (v) {
      v.addEventListener("error", function () { v.classList.add("is-hidden"); });
      v.addEventListener("loadeddata", function () { v.classList.remove("is-hidden"); });
    });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { visible.set(entry.target, entry.isIntersecting); });
        sync();
      }, { threshold: 0.12 });
      vids.forEach(function (v) { io.observe(v); });
    }
    document.addEventListener("moonlit:motion", function (event) {
      reduced = !!(event.detail && event.detail.reduced);
      sync();
    });
    document.addEventListener("visibilitychange", sync);
    sync();
  }

  /* ----------------------------------------------------------------------
     Embedded inside the homepage world portal: relay internal navigation to
     the parent so the shared score keeps playing and the URL updates.
     ---------------------------------------------------------------------- */
  function initEmbedBridge() {
    var embedded = false;
    try { embedded = window.parent !== window && /[?&]embed=1(?:&|$)/.test(location.search); } catch (e) {}
    if (!embedded) return;
    document.documentElement.setAttribute("data-embedded", "true");
    document.addEventListener("click", function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var a = event.target.closest ? event.target.closest("a[href]") : null;
      if (!a) return;
      var target = a.getAttribute("target");
      if (target && target !== "_self") return;
      var raw = a.getAttribute("href") || "";
      if (!raw || raw.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(raw)) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.protocol !== "http:" && url.protocol !== "https:" && url.protocol !== "file:") return;
      if (url.protocol !== "file:" && url.origin !== location.origin) return;
      event.preventDefault();
      try { window.parent.postMessage({ type: "moonlit:link", href: url.href, path: url.pathname + url.search + url.hash }, "*"); } catch (err) {}
    }, true);
    window.addEventListener("message", function (event) {
      var data = event.data || {};
      if (data.type === "moonlit:focus-main") {
        var h = document.querySelector("h1");
        if (h) { h.setAttribute("tabindex", "-1"); try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
      }
      if (data.type === "moonlit:scroll") {
        var raw = String(data.hash || "").replace(/^#/, "");
        var target = raw ? document.getElementById(raw) : null;
        if (!target) {
          // Support "section" or a link's hash that lands on another id.
          try { target = raw ? document.querySelector('[name="' + raw.replace(/"/g, "") + '"]') : null; } catch (e) {}
        }
        if (target) {
          try { target.scrollIntoView({ block: "start", behavior: "auto" }); } catch (e) { target.scrollIntoView(); }
          var heading = target.querySelector("h1, h2, h3, [tabindex]") || target;
          try { heading.setAttribute("tabindex", "-1"); heading.focus({ preventScroll: true }); } catch (e) {}
        } else if (raw === "") {
          window.scrollTo(0, 0);
          var top = document.querySelector("h1");
          if (top) { top.setAttribute("tabindex", "-1"); try { top.focus({ preventScroll: true }); } catch (e) {} }
        }
      }
    });
  }

  function boot() {
    initEmbedBridge();
    initMedia();
    initPlaces();
    initDrums();
    initBlockPrint();
    initPours();
    initWeather();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
