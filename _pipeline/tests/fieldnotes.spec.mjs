import { test, expect } from "@playwright/test";
import { track, assertClean, noHorizontalOverflow, scrollAndSettle } from "./helpers.mjs";

test.describe("Field notebooks and CV — the deeper pages stay connected", () => {
  test("About & CV: printable CV, five worlds, exact bio, working print button", async ({ page }) => {
    const errors = track(page);
    await page.goto("/about-burundi.html", { waitUntil: "load" });
    await page.waitForTimeout(500);
    await expect(page.locator("h1")).toContainText("Begin where");
    await expect(page.locator("#cv")).toHaveCount(1);
    await expect(page.locator("#bio")).toContainText("Nyanza-Lac");
    await expect(page.locator("#bio")).toContainText("Lake Tanganyika");
    await expect(page.locator("body")).not.toContainText("Gitega");
    await expect(page.locator("body")).toContainText("Living from Burundi to India, Dubai, and London taught me how to adapt to anything.");
    await expect(page.locator(".mini-route a")).toHaveCount(5);
    await expect(page.locator(".nav-back")).toHaveAttribute("href", "./index.html#worlds");
    await expect(page.locator(".chapter-pager__map")).toHaveAttribute("href", "./index.html#worlds");
    await expect(page.locator("#route .route-card")).toHaveCount(5);
    for (const id of ["burundi", "india", "dubai", "london", "ethiopia"]) {
      await expect(page.locator('.mini-route a[href="./worlds/' + id + '.html"]')).toHaveCount(1);
      await expect(page.locator('#route .route-card[href="./worlds/' + id + '.html"]')).toHaveCount(1);
    }
    await expect(page.locator(".cv-print-meta")).toContainText("Ethiopia");

    // window.print is called by the real button (install a harmless stub).
    await page.evaluate(() => {
      window.__printCalls = 0;
      window.print = () => { window.__printCalls += 1; };
    });
    await page.locator("[data-print-cv]").click();
    expect(await page.evaluate(() => window.__printCalls)).toBe(1);
    await expect.poll(() => page.evaluate(() => window.__printCalls)).toBe(1);
    await noHorizontalOverflow(page);
    assertClean(errors);
  });

  test("every project chapter loads, links back to the map and has no mobile overflow", async ({ page }) => {
    const errors = track(page);
    const failed = [];
    page.on("response", (res) => { if (res.status() >= 400) failed.push(res.status() + " " + res.url()); });
    const pages = [
      ["/projects/india-chapter.html", "Signals that"],
      ["/projects/dubai-chapter.html", "Systems"],
      ["/projects/london-chapter.html", "Quiet precision"],
      ["/projects/software-study.html", "Small software"],
      ["/projects/starter-template.html", ""]
    ];
    for (const [url, h1] of pages) {
      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(500);
      if (h1) await expect(page.locator("h1")).toContainText(h1);
      else await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator(".nav-back")).toHaveAttribute("href", "../index.html#worlds");
      await expect(page.locator(".mini-route a")).toHaveCount(5);
      await expect(page.locator(".chapter-pager__map")).toHaveAttribute("href", "../index.html#worlds");
      await noHorizontalOverflow(page);
    }
    expect(failed, "HTTP errors: " + failed.join(", ")).toEqual([]);
    assertClean(errors);
  });

  test("India tabs + copy feedback and London capsule schematic demo still work", async ({ page }) => {
    const errors = track(page);
    await page.goto("/projects/india-chapter.html", { waitUntil: "load" });
    await page.waitForTimeout(500);
    const tabs = page.locator("[data-code-tab]");
    await expect(tabs).toHaveCount(3);
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "false");
    const copy = page.locator("[data-copy-code]");
    await copy.scrollIntoViewIfNeeded();
    await copy.click();
    await expect(page.locator("[data-copy-status]")).toContainText(/Copied|Clipboard unavailable/);
    await expect(page.locator("#prototypes .proto-card")).toHaveCount(4);
    await expect(page.locator("#prototypes")).toContainText("Ultrasonic Proximity Traffic Light");
    await expect(page.locator("#prototypes")).toContainText("Joystick SG90 Servo");
    await expect(page.locator("#prototypes")).toContainText("16×2 LCD");

    await page.goto("/projects/london-chapter.html", { waitUntil: "load" });
    await page.waitForTimeout(500);
    await expect(page.locator("[data-capsule-sim]")).toBeVisible();
    await expect(page.locator(".sim")).toContainText("Interactive Schematic Demo — not lab data");
    await page.locator('[data-sim-action="good"]').click();
    await expect.poll(async () => (await page.locator('[data-sim-count="total"]').textContent()).trim(), { timeout: 6000 }).not.toBe("0");
    await page.locator('[data-sim-action="reset"]').click();
    await expect.poll(async () => (await page.locator('[data-sim-count="total"]').textContent()).trim()).toBe("0");
    await page.locator('[data-sim-action="auto"]').click();
    await expect.poll(async () => (await page.locator('[data-sim-count="total"]').textContent()).trim(), { timeout: 20000 }).toBe("5");
    await expect(page.locator("[data-sim-status]")).toContainText("Auto-run complete");
    await page.locator('[data-sim-action="reset"]').click();
    await noHorizontalOverflow(page);
    assertClean(errors);
  });

  test("starter template theme chips still switch the whole palette", async ({ page }) => {
    const errors = track(page);
    await page.goto("/projects/starter-template.html", { waitUntil: "load" });
    await page.waitForTimeout(400);
    const chips = page.locator("[data-theme-chip]");
    await expect(chips).toHaveCount(4);
    await page.locator('[data-theme-chip="london"]').click();
    await expect(page.locator("body")).toHaveAttribute("data-region", "london");
    await expect(page.locator('[data-theme-chip="london"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-theme-current]")).toHaveText("London");
    await page.locator('[data-theme-chip="india"]').click();
    await expect(page.locator("body")).toHaveAttribute("data-region", "india");
    assertClean(errors);
  });
});
