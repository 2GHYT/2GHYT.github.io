/* ==========================================================================
   Interactive Engineering Atlas — interactive schematic demo (London chapter)
   A deliberately simple, non-physical animation of the Unit 4004 capsule
   sorter: feed → camera scan → SG90 gate → GOOD / REJECT bin.
   Counts are simulation drops only — NOT lab data. Guarded so it exits
   quietly if the demo markup is absent. Respects prefers-reduced-motion.
   ========================================================================== */

(function () {
  "use strict";

  var sim = document.querySelector("[data-capsule-sim]");
  if (!sim) {
    return;
  }

  var guideGood = sim.querySelector("#sim-guide-good");
  var guideDefect = sim.querySelector("#sim-guide-defect");
  var capsule = sim.querySelector("#sim-capsule");
  var gateArm = sim.querySelector("#sim-gate-arm");
  var binGood = sim.querySelector("#sim-bin-good");
  var binReject = sim.querySelector("#sim-bin-reject");
  var statusEl = sim.querySelector("[data-sim-status]");
  var buttons = Array.prototype.slice.call(sim.querySelectorAll("[data-sim-action]"));

  if (!guideGood || !guideDefect || !capsule || !buttons.length) {
    return;
  }
  if (typeof guideGood.getTotalLength !== "function" || typeof guideDefect.getTotalLength !== "function") {
    return;
  }

  var countEls = {
    good: sim.querySelector('[data-sim-count="good"]'),
    defect: sim.querySelector('[data-sim-count="defect"]'),
    total: sim.querySelector('[data-sim-count="total"]')
  };

  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  var counters = { good: 0, defect: 0, total: 0 };
  var state = { running: false, auto: false };
  var token = 0;
  var cancelActive = null;

  var SCAN_POINT = { x: 330, y: 306 };

  var controlButtons = buttons.filter(function (button) {
    return button.getAttribute("data-sim-action") !== "reset";
  });

  function prefersReducedMotion() {
    return !!(reduceQuery && reduceQuery.matches);
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function nearestFraction(path, x, y) {
    var length = path.getTotalLength();
    if (!length) {
      return 0;
    }
    var samples = 240;
    var bestFraction = 0;
    var bestDistance = Infinity;
    for (var i = 0; i <= samples; i += 1) {
      var fraction = i / samples;
      var point = path.getPointAtLength(length * fraction);
      var dx = point.x - x;
      var dy = point.y - y;
      var distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestFraction = fraction;
      }
    }
    return bestFraction;
  }

  var scanFraction = {
    good: nearestFraction(guideGood, SCAN_POINT.x, SCAN_POINT.y),
    defect: nearestFraction(guideDefect, SCAN_POINT.x, SCAN_POINT.y)
  };

  function setBusy(busy) {
    controlButtons.forEach(function (button) {
      button.disabled = busy;
    });
    sim.setAttribute("aria-busy", busy ? "true" : "false");
  }

  function setStatus(text, tone) {
    if (!statusEl) {
      return;
    }
    statusEl.textContent = text;
    if (tone) {
      statusEl.setAttribute("data-tone", tone);
    } else {
      statusEl.removeAttribute("data-tone");
    }
  }

  function setScanning(scanning) {
    sim.classList.toggle("is-scanning", scanning);
  }

  function setGate(mode) {
    if (!gateArm) {
      return;
    }
    gateArm.style.transform = mode === "defect" ? "rotate(-42deg)" : "rotate(0deg)";
  }

  function renderCounters() {
    if (countEls.good) {
      countEls.good.textContent = String(counters.good);
    }
    if (countEls.defect) {
      countEls.defect.textContent = String(counters.defect);
    }
    if (countEls.total) {
      countEls.total.textContent = String(counters.total);
    }
  }

  function placeCapsule(path, fraction) {
    var length = path.getTotalLength();
    if (!length) {
      return;
    }
    var t = Math.min(1, Math.max(0, fraction));
    var position = path.getPointAtLength(length * t);
    var ahead = path.getPointAtLength(Math.min(length, length * t + 2));
    var behind = path.getPointAtLength(Math.max(0, length * t - 2));
    var angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
    capsule.setAttribute(
      "transform",
      "translate(" + position.x.toFixed(2) + " " + position.y.toFixed(2) + ") rotate(" + angle.toFixed(2) + ")"
    );
  }

  function flashBin(kind) {
    var target = kind === "good" ? binGood : binReject;
    if (!target) {
      return;
    }
    target.classList.remove("is-flashing");
    /* Restart the CSS animation if the same bin is hit twice in a row. */
    void target.getBoundingClientRect();
    target.classList.add("is-flashing");
    window.setTimeout(function () {
      target.classList.remove("is-flashing");
    }, 520);
  }

  function animateAlong(path, from, to, duration, runToken) {
    return new Promise(function (resolve) {
      var raf = 0;
      var started = 0;
      var done = false;

      function finish(value) {
        if (done) {
          return;
        }
        done = true;
        if (cancelActive === cancel) {
          cancelActive = null;
        }
        resolve(value);
      }

      function cancel() {
        window.cancelAnimationFrame(raf);
        finish(false);
      }

      function step(now) {
        if (runToken !== token) {
          finish(false);
          return;
        }
        if (!started) {
          started = now;
        }
        var progress = Math.min(1, (now - started) / Math.max(1, duration));
        placeCapsule(path, from + (to - from) * easeInOutQuad(progress));
        if (progress < 1) {
          raf = window.requestAnimationFrame(step);
        } else {
          finish(true);
        }
      }

      cancelActive = cancel;
      raf = window.requestAnimationFrame(step);
    });
  }

  function pause(duration, runToken) {
    return new Promise(function (resolve) {
      var timer = 0;
      var done = false;

      function finish(value) {
        if (done) {
          return;
        }
        done = true;
        if (cancelActive === cancel) {
          cancelActive = null;
        }
        resolve(value);
      }

      function cancel() {
        window.clearTimeout(timer);
        finish(false);
      }

      cancelActive = cancel;
      timer = window.setTimeout(function () {
        finish(runToken === token);
      }, Math.max(0, duration));
    });
  }

  async function runDrop(kind, runToken, speedFactor, prefix) {
    var path = kind === "good" ? guideGood : guideDefect;
    var reduced = prefersReducedMotion();
    var factor = speedFactor > 0 ? speedFactor : 1;
    var travel = (reduced ? 280 : 760) / factor;
    var scanPause = (reduced ? 160 : 520) / factor;
    var decisionPause = (reduced ? 80 : 220) / factor;
    var label = kind === "good" ? "good" : "defective";
    var pre = prefix ? prefix + " — " : "";

    capsule.classList.remove("is-visible", "is-good", "is-defect");
    capsule.classList.add(kind === "good" ? "is-good" : "is-defect");
    setGate("good");
    setScanning(false);
    placeCapsule(path, 0);

    /* Next animation frame applies the opacity transition from hidden. */
    window.requestAnimationFrame(function () {
      if (runToken === token) {
        capsule.classList.add("is-visible");
      }
    });
    setStatus(pre + "Feeding " + label + " capsule…", "neutral");

    var ok = await animateAlong(path, 0, scanFraction[kind], travel, runToken);
    if (!ok) {
      return false;
    }

    setScanning(true);
    setStatus(pre + "Camera scanning…", "scan");
    ok = await pause(scanPause, runToken);
    if (!ok) {
      return false;
    }

    setScanning(false);
    if (kind === "defect") {
      setGate("defect");
      setStatus(pre + "Vision result: defect — SG90 gate diverts to REJECT.", "bad");
    } else {
      setGate("good");
      setStatus(pre + "Vision result: good — capsule continues to GOOD.", "good");
    }

    ok = await pause(decisionPause, runToken);
    if (!ok) {
      return false;
    }

    ok = await animateAlong(path, scanFraction[kind], 1, travel, runToken);
    if (!ok) {
      return false;
    }

    capsule.classList.remove("is-visible");
    setGate("good");
    if (kind === "good") {
      counters.good += 1;
    } else {
      counters.defect += 1;
    }
    counters.total += 1;
    renderCounters();
    flashBin(kind);
    return true;
  }

  async function startDrop(kind) {
    if (state.running) {
      return;
    }
    state.running = true;
    state.auto = false;
    setBusy(true);
    token += 1;
    var runToken = token;

    var ok = await runDrop(kind, runToken, 1, "");
    if (runToken !== token) {
      return;
    }
    if (!ok) {
      state.running = false;
      setBusy(false);
      return;
    }

    state.running = false;
    setBusy(false);
    setStatus(
      kind === "good"
        ? "Done. Good capsule accepted — simulation only, not lab data."
        : "Done. Defective capsule rejected — simulation only, not lab data.",
      kind === "good" ? "good" : "bad"
    );
  }

  async function startAuto() {
    if (state.running) {
      return;
    }
    state.running = true;
    state.auto = true;
    setBusy(true);
    token += 1;
    var runToken = token;
    var sequence = ["good", "defect", "defect", "good", "good"];

    for (var i = 0; i < sequence.length; i += 1) {
      var prefix = "Auto-run " + (i + 1) + " / " + sequence.length;
      var ok = await runDrop(sequence[i], runToken, 1.4, prefix);
      if (!ok || runToken !== token) {
        return;
      }
      var gap = await pause(prefersReducedMotion() ? 40 : 180, runToken);
      if (!gap) {
        return;
      }
    }

    if (runToken !== token) {
      return;
    }
    state.running = false;
    state.auto = false;
    setBusy(false);
    setStatus("Auto-run complete — 5 simulated capsules. Not lab data.", "neutral");
  }

  function resetSim() {
    token += 1;
    if (typeof cancelActive === "function") {
      cancelActive();
      cancelActive = null;
    }
    state.running = false;
    state.auto = false;
    setBusy(false);
    setScanning(false);
    setGate("good");
    capsule.classList.remove("is-visible", "is-good", "is-defect");
    placeCapsule(guideGood, 0);
    if (binGood) {
      binGood.classList.remove("is-flashing");
    }
    if (binReject) {
      binReject.classList.remove("is-flashing");
    }
    counters.good = 0;
    counters.defect = 0;
    counters.total = 0;
    renderCounters();
    setStatus("Reset. Drop a good or defective capsule to run the schematic again.", "neutral");
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      var action = button.getAttribute("data-sim-action");
      if (action === "good") {
        startDrop("good");
      } else if (action === "defect") {
        startDrop("defect");
      } else if (action === "auto") {
        startAuto();
      } else if (action === "reset") {
        resetSim();
      }
    });
  });

  renderCounters();
  setBusy(false);
  setScanning(false);
  setGate("good");
  placeCapsule(guideGood, 0);
  capsule.classList.remove("is-visible");
  setStatus("Ready. Drop a good or defective capsule to run the schematic.", "neutral");
})();
