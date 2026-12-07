// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

// Port the dev server binds and the tests hit. Override when 3000 is taken by
// another project: `VISUAL_PORT=3111 npm run test:visual`. Passed to `next dev`
// explicitly so it binds this port or fails, rather than silently falling back
// to the next free one and leaving Playwright waiting on a port nothing serves.
const PORT = process.env.VISUAL_PORT ?? "3000";
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/visual",
  globalSetup: "./tests/visual/global-setup.ts",
  fullyParallel: false, // visual tests are flakier in parallel
  forbidOnly: !!process.env.CI,
  // 1 retry as a generic safety margin for transient failures (network blips,
  // resource contention on CI). The cold-start race that previously required
  // retries:2 was eliminated by switching to `npm run dev` + reuseExistingServer
  // (webServer block below). The GlitchTitle RAF jitter that required masking
  // tests is now masked at the screenshot level. Real regressions still fail
  // consistently across the retry, preserving detection.
  retries: 1,
  workers: 1, // single worker for stable screenshots
  reporter: process.env.CI ? "github" : "list",
  expect: {
    // Allow 0.2% pixel diff before failing — Tailwind v4 + font hinting can
    // jiggle 1–2px between renders even at the same resolution.
    toHaveScreenshot: { maxDiffPixelRatio: 0.002 },
  },
  use: {
    baseURL: BASE_URL,
    // The site follows the OS theme when nothing is saved, and Playwright
    // defaults to light, so the dark baselines pin the scheme explicitly.
    colorScheme: "dark",
    trace: "on-first-retry",
  },
  webServer: {
    // Use the dev server (not `next build && next start`) so:
    // - First-run wall time drops from ~30s (build + start) to ~5s (dev boot).
    // - Re-runs are near-instant: with reuseExistingServer the dev server
    //   started by `npm run dev` is reused across `npm run test:visual`
    //   invocations (per Playwright docs:
    //   https://playwright.dev/docs/test-webserver).
    // Tradeoff: dev mode renders without prod optimizations (no font
    //   preload, no image dimensions, etc.). Visual regression against dev
    //   may miss prod-specific bugs, but is sufficient for catching layout
    //   / color / content drift from dep bumps.
    // Caveat: reuseExistingServer trusts whatever already answers on this
    //   port. global-setup.ts checks the response really is this app and
    //   fails loudly if not; set VISUAL_PORT to use a different port.
    command: `npm run dev -- --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    {
      name: "desktop-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 5"] },
    },
  ],
});
