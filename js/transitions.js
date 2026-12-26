/* ==========================================================================
   Interactive Engineering Atlas — chapter veil transitions
   A tinted veil (well under 450 ms) when moving between chapters.
   Skipped entirely when prefers-reduced-motion is set. No dependencies.
   ========================================================================== */

(() => {
  "use strict";

  const STORE_KEY = "atlas:veil";
  const TINTS = {
    burundi: "#B3472A",
    india: "#D96B08",
    dubai: "#111B2E",
    london: "#143D30",
    atlas: "#1F2B28"
  };
  const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const prefersReduced = () => !!(reduceQuery && reduceQuery.matches);

  const tintFor = (href, declared) => {
    if (declared && TINTS[declared]) return TINTS[declared];
    let path = "";
    try {
      path = new URL(href, window.location.href).pathname.toLowerCase();
    } catch (e) {
      path = String(href || "").toLowerCase();
    }
    if (path.includes("burundi")) return TINTS.burundi;
    if (path.includes("india")) return TINTS.india;
    if (path.includes("dubai")) return TINTS.dubai;
    if (path.includes("london")) return TINTS.london;
    return TINTS.atlas;
  };

  const makeVeil = (tint) => {
    const veil = document.createElement("div");
    veil.className = "chapter-veil";
    veil.setAttribute("aria-hidden", "true");
    veil.style.background = `radial-gradient(120% 120% at 72% 26%, ${tint} 0%, #17201d 82%)`;
    veil.style.opacity = "0";
    return veil;
  };

  const clearStoredVeil = () => {
    try {
      window.sessionStorage.removeItem(STORE_KEY);
    } catch (e) {
      /* no-op */
    }
  };

  /* Incoming: fade the previous page's tint away immediately on the new page. */
  const playIncoming = () => {
    if (prefersReduced()) {
      clearStoredVeil();
      return;
    }
    let data = null;
    try {
      data = JSON.parse(window.sessionStorage.getItem(STORE_KEY) || "null");
    } catch (e) {
      data = null;
    }
    clearStoredVeil();
    if (!data || !data.tint || Date.now() - (data.at || 0) > 2000) return;

    const veil = makeVeil(data.tint);
    veil.style.opacity = "1";
    document.body.appendChild(veil);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        veil.classList.add("is-active");
        veil.style.opacity = "0";
      });
    });
    window.setTimeout(() => veil.remove(), 360);
  };

  let navigating = false;

  window.addEventListener("pageshow", () => {
    navigating = false;
    document.querySelectorAll(".chapter-veil").forEach((veil) => veil.remove());
  });

  const playOutgoing = (href, tint) => {
    if (navigating) return;
    navigating = true;
    try {
      window.sessionStorage.setItem(STORE_KEY, JSON.stringify({ tint, at: Date.now() }));
    } catch (e) {
      /* storage is optional */
    }
    const veil = makeVeil(tint);
    document.body.appendChild(veil);
    requestAnimationFrame(() => {
      veil.classList.add("is-active");
      veil.style.opacity = "1";
    });
    window.setTimeout(() => {
      window.location.href = href;
    }, 290);
  };

  document.addEventListener("click", (event) => {
    if (prefersReduced()) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest ? event.target.closest("a[href]") : null;
    if (!link) return;
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download")) return;
    if (link.dataset.veil === "false") return;
    if (link.hasAttribute("data-no-veil")) return;

    let url;
    try {
      url = new URL(link.getAttribute("href"), window.location.href);
    } catch (e) {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (url.protocol !== "http:" && url.protocol !== "https:") return;
    const samePage = url.pathname === window.location.pathname && url.search === window.location.search;
    if (samePage) return;
    if (!/\.html?$/i.test(url.pathname) && !url.pathname.endsWith("/")) return;

    event.preventDefault();
    playOutgoing(url.href, tintFor(url.href, link.dataset.region));
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", playIncoming);
  } else {
    playIncoming();
  }
})();
