/* ==========================================================================
   Interactive Engineering Atlas — page behaviour (classic script)
   Flat-map orchestration, index filtering, command palette and chapter tools.
   No modules, no runtime fetch for map data, no external libraries.
   ========================================================================== */

(function () {
  "use strict";

  var ATLAS = window.ATLAS || {};
  var body = document.body;
  var root = body.dataset.root === ".." ? ".." : ".";
  var page = body.dataset.page || "";
  var isHome = page === "home";
  var homeUrl = root === "." ? "./index.html" : "../index.html";

  function reduceMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function resolveUrl(path) {
    if (!path) return "";
    if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
    return root + "/" + String(path).replace(/^\/+/, "");
  }

  function scrollToId(id, behavior) {
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: behavior || (reduceMotion() ? "auto" : "smooth"), block: "start" });
  }

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ---- header height + year ---------------------------------------------- */

  var headerEl = document.querySelector("[data-site-header]");
  function measureHeader() {
    if (!headerEl) return;
    var h = Math.ceil(headerEl.clientHeight);
    if (h > 0) document.documentElement.style.setProperty("--header-h", h + "px");
  }
  measureHeader();
  if (headerEl && "ResizeObserver" in window) {
    new ResizeObserver(measureHeader).observe(headerEl);
  } else {
    window.addEventListener("resize", measureHeader);
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-year]"), function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---- draft pill --------------------------------------------------------- */

  (function initDraftPill() {
    var pill = document.querySelector("[data-draft-pill]");
    if (!pill) return;
    var dismissed = readStorage("atlas:draft-dismissed") === "1";
    if (dismissed) {
      pill.hidden = true;
      return;
    }
    var close = pill.querySelector("[data-dismiss-draft]");
    if (!close) return;
    close.addEventListener("click", function () {
      pill.hidden = true;
      writeStorage("atlas:draft-dismissed", "1");
    });
  })();

  /* ---- print CV ----------------------------------------------------------- */

  Array.prototype.forEach.call(document.querySelectorAll("[data-print-cv]"), function (button) {
    button.addEventListener("click", function () {
      try {
        window.print();
      } catch (e) {
        /* printing can be blocked by an embedding environment */
      }
    });
  });

  /* ---- project index ------------------------------------------------------ */

  var indexLedgerEl = document.querySelector("[data-index-ledger]");
  var indexFiltersEl = document.querySelector("[data-index-filters]");
  var indexCountEl = document.querySelector("[data-index-count]");
  var indexEmptyEl = document.querySelector("[data-index-empty]");
  var activeFilter = "all";

  function initIndex() {
    if (!isHome || !indexLedgerEl) return;
    var filters = ATLAS.filters || [{ id: "all", label: "All disciplines" }];
    var projects = ATLAS.projects || [];

    if (indexFiltersEl) {
      indexFiltersEl.innerHTML = filters
        .map(function (filter) {
          return (
            '<button class="filter-btn" type="button" data-filter="' +
            esc(filter.id) +
            '" aria-pressed="' +
            (filter.id === "all" ? "true" : "false") +
            '">' +
            esc(filter.label) +
            "</button>"
          );
        })
        .join("");
    }

    function applyFilter(filterId) {
      activeFilter = filterId;
      var visible = projects.filter(function (project) {
        return filterId === "all" || (project.filters || []).indexOf(filterId) !== -1;
      });
      if (indexFiltersEl) {
        Array.prototype.forEach.call(indexFiltersEl.querySelectorAll("[data-filter]"), function (button) {
          button.setAttribute("aria-pressed", button.dataset.filter === filterId ? "true" : "false");
        });
      }
      indexLedgerEl.innerHTML = visible
        .map(function (project) {
          var region = project.region && ATLAS.regions ? ATLAS.regions[project.region] : null;
          var accent = region ? region.accent : "#B17B43";
          return (
            '<a class="ledger-row" href="' +
            esc(resolveUrl(project.chapter)) +
            '"' +
            (region ? ' data-region="' + esc(region.id) + '"' : ' data-region="atlas"') +
            ' data-veil style="--row-accent:' +
            esc(accent) +
            '">' +
            '<span class="ledger-num">' +
            esc(project.number) +
            "</span>" +
            '<span class="ledger-main">' +
            '<span class="ledger-kicker">' +
            esc(project.kicker) +
            "</span>" +
            '<span class="ledger-title">' +
            esc(project.title) +
            "</span>" +
            '<span class="ledger-blurb">' +
            esc(project.blurb) +
            "</span>" +
            '<span class="ledger-tags">' +
            (project.tags || [])
              .map(function (tag) {
                return '<span class="tag">' + esc(tag) + "</span>";
              })
              .join("") +
            "</span>" +
            "</span>" +
            '<span class="ledger-stack">' +
            esc(project.stack) +
            "</span>" +
            '<span class="ledger-status">' +
            esc(project.status) +
            "</span>" +
            '<span class="ledger-arrow" aria-hidden="true">↗</span>' +
            "</a>"
          );
        })
        .join("");

      if (indexCountEl) {
        var count = visible.length;
        indexCountEl.textContent = (count < 10 ? "0" : "") + count + (count === 1 ? " project shown" : " projects shown");
      }
      if (indexEmptyEl) indexEmptyEl.hidden = visible.length !== 0;
      indexLedgerEl.hidden = visible.length === 0;
    }

    if (indexFiltersEl) {
      indexFiltersEl.addEventListener("click", function (event) {
        var button = event.target.closest ? event.target.closest("[data-filter]") : null;
        if (button) applyFilter(button.dataset.filter);
      });
    }
    if (indexEmptyEl) {
      indexEmptyEl.addEventListener("click", function (event) {
        if (event.target.closest && event.target.closest("[data-clear-filter]")) applyFilter("all");
      });
    }
    applyFilter("all");
  }

  initIndex();

  /* ---- homepage flat map -------------------------------------------------- */

  var map = null;
  var mapStage = null;
  var activePreviewId = null;
  var navigating = false;
  var previewEl = null;
  var tooltipEl = null;
  var tooltipTimer = 0;

  function regionLabel(region) {
    return region.mapLabel || region.label;
  }

  function updateDock() {
    var dock = document.querySelector("[data-route-dock]");
    if (!dock) return;
    Array.prototype.forEach.call(dock.querySelectorAll("[data-route-stop]"), function (button) {
      button.setAttribute("aria-pressed", button.dataset.routeStop === activePreviewId ? "true" : "false");
    });
  }

  function hideTooltip() {
    if (!tooltipEl) return;
    tooltipEl.hidden = true;
    tooltipEl.classList.remove("is-visible");
  }

  function showTooltip(id, point) {
    if (!tooltipEl) return;
    if (!id || !ATLAS.regions || !ATLAS.regions[id] || !point) {
      hideTooltip();
      return;
    }
    var region = ATLAS.regions[id];
    tooltipEl.innerHTML =
      '<span class="map-tooltip__kicker">' +
      esc(region.number ? "Stop " + region.number + " · " + region.chapterType : region.chapterType) +
      "</span>" +
      '<span class="map-tooltip__title">' +
      esc(regionLabel(region)) +
      "</span>" +
      '<span class="map-tooltip__hint">Click to zoom in and enter the chapter</span>';
    tooltipEl.hidden = false;
    tooltipEl.classList.add("is-visible");
    var pad = 14;
    var tipW = tooltipEl.offsetWidth || 230;
    var tipH = tooltipEl.offsetHeight || 76;
    var x = point.clientX + pad;
    var y = point.clientY - tipH - pad;
    if (x + tipW > window.innerWidth - 10) x = point.clientX - tipW - pad;
    if (y < 10) y = point.clientY + pad;
    if (x < 10) x = 10;
    tooltipEl.style.left = Math.round(x) + "px";
    tooltipEl.style.top = Math.round(y) + "px";
    window.clearTimeout(tooltipTimer);
  }

  function hidePreview() {
    if (previewEl) previewEl.hidden = true;
    activePreviewId = null;
    if (map) map.setActiveRegion(null);
    updateDock();
  }

  function showPreview(id) {
    var region = ATLAS.regions && ATLAS.regions[id];
    if (!previewEl || !region) return;
    var accent = region.accent || "#B3472A";
    previewEl.style.setProperty("--preview-accent", accent);
    previewEl.innerHTML =
      '<div class="map-preview__top">' +
      '<span class="map-preview__index">' +
      esc(region.number ? "Stop " + region.number + " / 04" : "Lived in") +
      "</span>" +
      '<button class="map-preview__close" type="button" data-map-preview-close aria-label="Close country preview">×</button>' +
      "</div>" +
      '<p class="map-preview__kicker">' +
      esc(region.chapterType) +
      "</p>" +
      '<h2 class="map-preview__title">' +
      esc(regionLabel(region)) +
      "</h2>" +
      '<p class="map-preview__note">' +
      esc(region.note) +
      "</p>" +
      '<p class="map-preview__meta"><span>' +
      esc(region.coordinates) +
      "</span><span>" +
      esc(region.country) +
      "</span></p>" +
      '<a class="map-preview__enter" href="' +
      esc(resolveUrl(region.chapter)) +
      '" data-map-enter data-no-veil>' +
      esc(region.chapterCta || "Enter Chapter") +
      ' <span aria-hidden="true">→</span></a>' +
      '<p class="map-preview__hint">Second click on the dock button also enters.</p>';
    previewEl.hidden = false;
    var closeButton = previewEl.querySelector("[data-map-preview-close]");
    if (closeButton) closeButton.addEventListener("click", hidePreview);
    var enter = previewEl.querySelector("[data-map-enter]");
    if (enter) {
      enter.addEventListener("click", function (event) {
        if (navigating) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        enterRegion(id, { fromPreview: true });
      });
    }
    updateDock();
  }

  function showVeil(accent) {
    return new Promise(function (resolve) {
      if (reduceMotion()) {
        resolve();
        return;
      }
      var veil = document.createElement("div");
      veil.className = "map-veil";
      veil.setAttribute("aria-hidden", "true");
      veil.style.background = accent;
      document.body.appendChild(veil);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          veil.classList.add("is-active");
          window.setTimeout(function () {
            resolve();
          }, 350);
        });
      });
      window.setTimeout(function () {
        if (veil.parentNode) veil.remove();
      }, 1200);
    });
  }

  function navigateToRegion(id) {
    var region = ATLAS.regions && ATLAS.regions[id];
    if (!region || !region.chapter) return;
    try {
      window.sessionStorage.setItem("atlas:veil", JSON.stringify({ tint: region.accent || "#17201d", at: Date.now() }));
    } catch (e) {
      /* session storage is optional */
    }
    window.location.href = resolveUrl(region.chapter);
  }

  function enterRegion(id, options) {
    if (navigating) return;
    var region = ATLAS.regions && ATLAS.regions[id];
    if (!region || !region.chapter) return;
    navigating = true;
    activePreviewId = id;
    if (map) map.setActiveRegion(id);
    updateDock();
    showPreview(id);
    hideTooltip();
    var finish = function () {
      if (reduceMotion()) {
        navigateToRegion(id);
        return;
      }
      showVeil(region.accent || "#B3472A").then(function () {
        navigateToRegion(id);
      });
    };
    if (map && !reduceMotion()) {
      map
        .flyToRegion(id)
        .then(function (completed) {
          if (!completed) {
            navigating = false;
            return;
          }
          finish();
        })
        .catch(function () {
          navigating = false;
        });
    } else {
      finish();
    }
    void options;
  }

  function previewRegion(id, options) {
    var region = ATLAS.regions && ATLAS.regions[id];
    if (navigating) return;
    if (!region) return;
    if (activePreviewId === id && previewEl && !previewEl.hidden && options && options.secondClickEnters) {
      enterRegion(id, { fromDock: true });
      return;
    }
    activePreviewId = id;
    if (map) map.setActiveRegion(id);
    updateDock();
    showPreview(id);
    hideTooltip();
    if (map) map.flyToRegion(id);
  }

  function resetMapView() {
    if (!map) return;
    hidePreview();
    map.resetView();
    hideTooltip();
  }

  function initHomeMap() {
    mapStage = document.querySelector("[data-map-stage]");
    if (!mapStage) return;
    previewEl = document.querySelector("[data-map-preview]");
    tooltipEl = document.querySelector("[data-map-tooltip]");
    var loadingEl = document.querySelector("[data-map-loading]");
    var errorEl = document.querySelector("[data-map-error]");

    function disableMapControls() {
      Array.prototype.forEach.call(
        document.querySelectorAll("[data-map-zoom], [data-map-reset], [data-map-toggle], [data-dock-reset]"),
        function (button) {
          button.disabled = true;
          button.setAttribute("aria-disabled", "true");
        }
      );
      mapStage.setAttribute("aria-disabled", "true");
      mapStage.tabIndex = -1;
    }

    // Bind the route dock before map init so it still opens chapters if the
    // map engine or data fails to load.
    var dock = document.querySelector("[data-route-dock]");
    if (dock) {
      Array.prototype.forEach.call(dock.querySelectorAll("[data-route-stop]"), function (button) {
        button.addEventListener("click", function () {
          var id = button.dataset.routeStop;
          var fallback = ATLAS.regions && ATLAS.regions[id];
          if (!id || !fallback) return;
          if (!map) {
            window.location.href = resolveUrl(fallback.chapter);
            return;
          }
          if (activePreviewId === id && previewEl && !previewEl.hidden) {
            enterRegion(id, { fromDock: true });
          } else {
            previewRegion(id, { secondClickEnters: true });
          }
        });
      });
    }
    updateDock();

    if (!window.AtlasMap || !window.WORLD_ATLAS_DATA) {
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) errorEl.hidden = false;
      mapStage.setAttribute("aria-busy", "false");
      disableMapControls();
      return;
    }

    try {
      map = window.AtlasMap.init(mapStage, {
        onHover: function (id, point) {
          showTooltip(id, point);
        },
        onCountryClick: function (id) {
          enterRegion(id, { fromMap: true });
        }
      });
    } catch (error) {
      map = null;
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) errorEl.hidden = false;
      mapStage.setAttribute("aria-busy", "false");
      disableMapControls();
      return;
    }

    mapStage.setAttribute("aria-busy", "false");
    if (loadingEl) loadingEl.hidden = true;
    if (errorEl) errorEl.hidden = true;
    window.AtlasMap._instance = map;

    var liveStatus = document.querySelector("[data-map-status]");
    if (liveStatus) liveStatus.textContent = "Map ready. Four lived-in countries: Burundi, India, Dubai and the United Kingdom.";

    Array.prototype.forEach.call(document.querySelectorAll("[data-map-reset], [data-dock-reset]"), function (button) {
      button.addEventListener("click", resetMapView);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-map-zoom]"), function (button) {
      button.addEventListener("click", function () {
        if (!map) return;
        var dir = button.dataset.mapZoom;
        if (dir === "in") map.zoomIn();
        else map.zoomOut();
      });
    });

    var initialLayers = (ATLAS.map && ATLAS.map.initialLayers) || { routes: true, labels: true };
    Array.prototype.forEach.call(document.querySelectorAll("[data-map-toggle]"), function (button) {
      var layer = button.dataset.mapToggle;
      var on = initialLayers[layer] !== false;
      if (layer === "borders") on = !!(map.getState() && map.getState().layers.borders);
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.addEventListener("click", function () {
        var nextOn = button.getAttribute("aria-pressed") !== "true";
        button.setAttribute("aria-pressed", nextOn ? "true" : "false");
        var update = {};
        update[layer] = nextOn;
        map.setLayers(update);
      });
    });

    // Escape closes an open preview (unless the palette is open).
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      var palette = document.querySelector("[data-palette]");
      if (palette && palette.open) return;
      if (previewEl && !previewEl.hidden) hidePreview();
    });

    window.addEventListener("pageshow", function () {
      navigating = false;
      Array.prototype.forEach.call(document.querySelectorAll(".map-veil"), function (veil) {
        veil.remove();
      });
    });
  }

  initHomeMap();

  /* ---- command palette ---------------------------------------------------- */

  function initPalette() {
    var dialog = document.querySelector("[data-palette]");
    var input = document.querySelector("[data-palette-input]");
    var list = document.querySelector("[data-palette-list]");
    var openers = Array.prototype.slice.call(document.querySelectorAll("[data-open-palette]"));
    if (!dialog || !input || !list || !openers.length) return;
    var items = [];
    var visible = [];
    var selected = 0;
    var lastFocus = null;

    function currentSections() {
      var result = [];
      Array.prototype.forEach.call(document.querySelectorAll("main section[id]"), function (section) {
        var heading = section.querySelector("h1, h2, h3");
        if (!heading) return;
        var label = heading.textContent.replace(/\s+/g, " ").trim();
        if (!label) return;
        result.push({
          kind: "Section",
          label: label.length > 66 ? label.slice(0, 63) + "…" : label,
          hint: "On this page",
          run: function () {
            scrollToId(section.id);
          }
        });
      });
      return result;
    }

    function buildItems() {
      var collected = [];
      var order = ATLAS.regionOrder || [];
      order.forEach(function (id) {
        var region = ATLAS.regions[id];
        if (!region) return;
        collected.push({
          kind: "Map",
          label: regionLabel(region),
          hint: region.coordinates,
          keywords: region.chapterType + " " + region.country + " map chapter",
          run: function () {
            if (isHome && map) {
              enterRegion(id, { fromPalette: true });
            } else {
              window.location.href = resolveUrl(region.chapter);
            }
          }
        });
      });
      collected.push({
        kind: "Page",
        label: "Atlas map",
        hint: "Home",
        run: function () {
          if (isHome) scrollToId("map");
          else window.location.href = homeUrl + "#map";
        }
      });
      collected.push({
        kind: "Page",
        label: "About & CV — Burundi",
        hint: "Origin chapter",
        href: resolveUrl("about-burundi.html")
      });
      collected.push({
        kind: "Page",
        label: "Project index",
        hint: (ATLAS.projects ? ATLAS.projects.length : 0) + " entries",
        run: function () {
          if (isHome) scrollToId("index");
          else window.location.href = homeUrl + "#index";
        }
      });
      (ATLAS.projects || []).forEach(function (project) {
        collected.push({
          kind: "Chapter",
          label: project.title,
          hint: project.kicker,
          href: resolveUrl(project.chapter),
          keywords: (project.tags || []).join(" ") + " " + project.stack + " " + project.status
        });
      });
      collected.push({
        kind: "Page",
        label: "Starter chapter",
        hint: "Blank theme template",
        href: resolveUrl(ATLAS.meta.starter)
      });
      collected.push({
        kind: "Link",
        label: "GitHub profile",
        hint: "External",
        href: ATLAS.github
      });
      currentSections().forEach(function (section) {
        collected.push(section);
      });
      return collected.map(function (item, index) {
        return Object.assign({ index: index }, item);
      });
    }

    function renderList() {
      var query = input.value.trim().toLowerCase();
      visible = items.filter(function (item) {
        if (!query) return true;
        var haystack = (item.label + " " + item.kind + " " + (item.hint || "") + " " + (item.keywords || "")).toLowerCase();
        return query.split(/\s+/).every(function (part) {
          return haystack.indexOf(part) !== -1;
        });
      });
      if (selected >= visible.length) selected = Math.max(0, visible.length - 1);
      list.innerHTML = "";
      if (!visible.length) {
        var empty = document.createElement("li");
        empty.className = "palette-empty";
        empty.textContent = "Nothing matches that yet. Try “map”, “embedded”, “London” or “CV”.";
        list.appendChild(empty);
        return;
      }
      visible.forEach(function (item, index) {
        var li = document.createElement("li");
        li.setAttribute("role", "presentation");
        var button = document.createElement("button");
        button.type = "button";
        button.className = "palette-item";
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", index === selected ? "true" : "false");
        button.dataset.paletteIndex = String(index);
        if (index === selected) button.classList.add("is-selected");
        button.innerHTML =
          '<span class="palette-item__kind">' +
          esc(item.kind) +
          '</span><span class="palette-item__label">' +
          esc(item.label) +
          '</span><span class="palette-item__hint">' +
          esc(item.hint || "") +
          "</span>";
        button.addEventListener("mousemove", function () {
          if (selected !== index) {
            selected = index;
            updateSelection();
          }
        });
        button.addEventListener("click", function () {
          activate(item);
        });
        li.appendChild(button);
        list.appendChild(li);
      });
    }

    function updateSelection() {
      Array.prototype.forEach.call(list.querySelectorAll(".palette-item"), function (button, index) {
        var on = index === selected;
        button.classList.toggle("is-selected", on);
        button.setAttribute("aria-selected", on ? "true" : "false");
        if (on) button.scrollIntoView({ block: "nearest" });
      });
    }

    function closePalette() {
      if (typeof dialog.close === "function" && dialog.open) dialog.close();
      else dialog.removeAttribute("open");
      body.classList.remove("has-palette");
    }

    function activate(item) {
      if (!item) return;
      closePalette();
      if (item.run) {
        item.run();
        return;
      }
      if (item.href) window.location.href = item.href;
    }

    function openPalette() {
      lastFocus = document.activeElement;
      items = buildItems();
      input.value = "";
      selected = 0;
      body.classList.add("has-palette");
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      renderList();
      requestAnimationFrame(function () {
        input.focus();
        input.select();
      });
    }

    openers.forEach(function (button) {
      button.addEventListener("click", openPalette);
    });
    var closeButton = dialog.querySelector("[data-close-palette]");
    if (closeButton) closeButton.addEventListener("click", closePalette);

    input.addEventListener("input", function () {
      selected = 0;
      renderList();
    });

    function onListKey(event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (!visible.length) return;
        selected = (selected + 1) % visible.length;
        updateSelection();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (!visible.length) return;
        selected = (selected - 1 + visible.length) % visible.length;
        updateSelection();
      } else if (event.key === "Enter") {
        event.preventDefault();
        activate(visible[selected]);
      } else if (event.key === "Escape") {
        event.preventDefault();
        closePalette();
        if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
      }
    }
    input.addEventListener("keydown", onListKey);
    list.addEventListener("keydown", onListKey);

    dialog.addEventListener("close", function () {
      body.classList.remove("has-palette");
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
        lastFocus = null;
      }
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closePalette();
    });
    document.addEventListener("keydown", function (event) {
      if (event.repeat || event.altKey) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.open) closePalette();
        else openPalette();
      }
    });
  }

  initPalette();

  /* ---- code viewers + copy ------------------------------------------------ */

  function initCodeViewers() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-code-viewer]"), function (viewer) {
      var tabs = Array.prototype.slice.call(viewer.querySelectorAll("[data-code-tab]"));
      var panels = Array.prototype.slice.call(viewer.querySelectorAll("[data-code-panel]"));
      var copyBtn = viewer.querySelector("[data-copy-code]");
      var copyLabel = viewer.querySelector("[data-copy-label]");
      var status = viewer.querySelector("[data-copy-status]");
      if (!tabs.length || !panels.length) return;
      var activeIndex = 0;
      var resetTimer = 0;

      function select(index, focus) {
        activeIndex = Math.max(0, Math.min(tabs.length - 1, index));
        tabs.forEach(function (tab, i) {
          var on = i === activeIndex;
          tab.classList.toggle("is-active", on);
          tab.setAttribute("aria-selected", on ? "true" : "false");
          tab.tabIndex = on ? 0 : -1;
          if (on && focus) tab.focus();
        });
        panels.forEach(function (panel, i) {
          panel.hidden = i !== activeIndex;
        });
        if (status) status.textContent = "";
      }

      tabs.forEach(function (tab, index) {
        tab.addEventListener("click", function () {
          select(index);
        });
        tab.addEventListener("keydown", function (event) {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            select((index + 1) % tabs.length, true);
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            select((index - 1 + tabs.length) % tabs.length, true);
          } else if (event.key === "Home") {
            event.preventDefault();
            select(0, true);
          } else if (event.key === "End") {
            event.preventDefault();
            select(tabs.length - 1, true);
          }
        });
      });

      function selectedCode() {
        var panel = panels[activeIndex];
        var code = panel ? panel.querySelector("code") : null;
        return code ? code.textContent : "";
      }

      function legacyCopy(text) {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        area.style.pointerEvents = "none";
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try {
          ok = document.execCommand("copy");
        } catch (e) {
          ok = false;
        }
        area.remove();
        return ok;
      }

      if (copyBtn) {
        copyBtn.addEventListener("click", async function () {
          var text = selectedCode();
          if (!text) return;
          var ok = false;
          try {
            if (navigator.clipboard && window.isSecureContext) {
              await navigator.clipboard.writeText(text);
              ok = true;
            }
          } catch (e) {
            ok = false;
          }
          if (!ok) ok = legacyCopy(text);
          if (copyLabel) copyLabel.textContent = ok ? "Copied" : "Copy";
          copyBtn.classList.toggle("is-copied", ok);
          if (status) {
            status.textContent = ok
              ? "Copied the active tab. Draft snippets — check them before reuse."
              : "Clipboard unavailable here — select the code and copy manually.";
          }
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            if (copyLabel) copyLabel.textContent = "Copy";
            copyBtn.classList.remove("is-copied");
            if (status) status.textContent = "";
          }, 2400);
        });
      }
      select(0);
    });
  }

  initCodeViewers();

  /* ---- London BOM --------------------------------------------------------- */

  (function initBom() {
    var tbody = document.querySelector("[data-bom-body]");
    if (!tbody || !Array.isArray(ATLAS.bom)) return;
    tbody.innerHTML = ATLAS.bom
      .map(function (row) {
        return (
          "<tr><td><strong>" +
          esc(row.item) +
          '</strong></td><td class="num">' +
          esc(row.spec) +
          '</td><td class="num">' +
          esc(row.qty) +
          "</td><td>" +
          esc(row.role) +
          "</td></tr>"
        );
      })
      .join("");
  })();

  /* ---- Dubai GLB slot ----------------------------------------------------- */

  (function initGlbSlots() {
    var slots = Array.prototype.slice.call(document.querySelectorAll("[data-glb-slot]"));
    if (!slots.length) return;

    function activate(slot) {
      var raw = slot.getAttribute("data-glb-src");
      if (!raw || raw === "TODO") return;
      var src = /^(https?:|\.\.?\/|\/)/.test(raw) ? raw : resolveUrl(raw);
      var placeholder = slot.querySelector(".glb-slot__hint");
      if (!window.AtlasGLBViewer || typeof window.AtlasGLBViewer.initGlbViewer !== "function") {
        if (placeholder) placeholder.textContent = "The GLB viewer script is not loaded on this page; the slot is still ready for a model.";
        return;
      }
      Promise.resolve(
        window.AtlasGLBViewer.initGlbViewer(slot, src, {
          accent: getComputedStyle(body).getPropertyValue("--accent-glow").trim() || "#f0b97e"
        })
      )
        .then(function () {
          slot.classList.add("is-live");
          var badge = document.createElement("span");
          badge.className = "glb-slot__badge";
          badge.textContent = "Drag to orbit · GLB viewer";
          slot.appendChild(badge);
        })
        .catch(function () {
          if (placeholder) placeholder.textContent = "The viewer could not load this .glb. Check the file path; the placeholder is still a valid slot.";
        });
    }

    if (!("IntersectionObserver" in window)) {
      slots.forEach(activate);
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            observer.unobserve(entry.target);
            activate(entry.target);
          }
        });
      },
      { rootMargin: "240px 0px" }
    );
    slots.forEach(function (slot) {
      if (slot.getAttribute("data-glb-src")) observer.observe(slot);
    });
  })();

  /* ---- starter theme preview --------------------------------------------- */

  (function initThemePreview() {
    var chips = Array.prototype.slice.call(document.querySelectorAll("[data-theme-chip]"));
    if (!chips.length || !ATLAS.regions) return;
    function setRegion(regionId) {
      if (!ATLAS.regions[regionId]) return;
      body.dataset.region = regionId;
      chips.forEach(function (chip) {
        chip.setAttribute("aria-pressed", chip.dataset.themeChip === regionId ? "true" : "false");
      });
      var live = document.querySelector("[data-theme-current]");
      if (live) live.textContent = ATLAS.regions[regionId].label;
      measureHeader();
    }
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        setRegion(chip.dataset.themeChip);
      });
    });
    setRegion(body.dataset.region || "burundi");
  })();
})();
