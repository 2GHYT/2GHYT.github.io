import { defineConfig } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const BASE = "http://127.0.0.1:4173";

// Use an installed Chromium browser when present (Edge/Chrome); otherwise
// fall back to Playwright's bundled Chromium (npx playwright install chromium).
const browserCandidates = [
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
].filter(Boolean);
const executablePath = browserCandidates.find((candidate) => fs.existsSync(candidate));
const launchOptions = executablePath ? { executablePath } : {};

export default defineConfig({
  testDir: path.join(dir, "tests"),
  testMatch: "**/*.spec.mjs",
  outputDir: path.join(dir, "test-results"),
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: path.join(dir, "playwright-report"), open: "never" }],
    ["json", { outputFile: path.join(dir, "test-results", "results.json") }]
  ],
  use: {
    baseURL: BASE,
    headless: true,
    launchOptions,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 20_000
  },
  projects: [
    {
      name: "desktop",
      use: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
    },
    {
      name: "mobile",
      use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
    }
  ],
  webServer: {
    command: "node serve.mjs",
    cwd: dir,
    url: BASE + "/index.html",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
