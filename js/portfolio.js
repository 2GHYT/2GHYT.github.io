/* ==========================================================================
   The Moonlit Route — portfolio modules on the world pages
   Code viewer tabs + copy, and the printable CV button. Everything guards
   itself so the file is harmless on worlds that do not use a module.
   ========================================================================== */
(function () {
  "use strict";

  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function initCodeViewers() {
    $$("[data-code-viewer]").forEach(function (viewer) {
      var tabs = $$("[data-code-tab]", viewer);
      var panels = $$("[data-code-panel]", viewer);
      var copyBtn = viewer.querySelector("[data-copy-code]");
      var copyLabel = viewer.querySelector("[data-copy-label]");
      var status = viewer.querySelector("[data-copy-status]");
      if (!tabs.length) return;

      function select(tab, focus) {
        var panelId = tab.getAttribute("aria-controls");
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.setAttribute("tabindex", on ? "0" : "-1");
          t.classList.toggle("is-active", on);
        });
        panels.forEach(function (p) {
          var on = p.id === panelId;
          p.hidden = !on;
          p.classList.toggle("is-active", on);
        });
        if (focus) { try { tab.focus(); } catch (e) {} }
        if (status) status.textContent = "";
      }

      tabs.forEach(function (tab, index) {
        tab.addEventListener("click", function () { select(tab, false); });
        tab.addEventListener("keydown", function (event) {
          var next = null;
          if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
          else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = tabs.length - 1;
          if (next != null) { event.preventDefault(); select(tabs[next], true); }
        });
      });

      function activeCode() {
        var activeTab = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
        var panel = document.getElementById(activeTab.getAttribute("aria-controls"));
        var code = panel ? panel.querySelector("code") : null;
        return code ? code.textContent : "";
      }
      if (copyBtn) {
        copyBtn.addEventListener("click", function () {
          var text = activeCode();
          var done = function (ok) {
            if (copyLabel) copyLabel.textContent = ok ? "Copied" : "Copy";
            copyBtn.classList.toggle("is-copied", ok);
            if (status) status.textContent = ok ? "Code copied to clipboard." : "Clipboard unavailable — select the code block and copy it.";
            window.setTimeout(function () {
              if (copyLabel) copyLabel.textContent = "Copy";
              copyBtn.classList.remove("is-copied");
            }, 2200);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () { done(fallbackCopy(text)); });
          } else {
            done(fallbackCopy(text));
          }
        });
      }
      select(tabs[0], false);
    });
  }

  function fallbackCopy(text) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(area);
      return !!ok;
    } catch (e) { return false; }
  }

  function initPrintCv() {
    var btn = document.querySelector("[data-print-cv]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      try { window.print(); } catch (e) {}
    });
  }

  function boot() {
    initCodeViewers();
    initPrintCv();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
