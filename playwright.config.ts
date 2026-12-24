import { defineConfig, devices } from "@playwright/test";

// The container of the CI has every browser. A developer needs Chromium only.
const safari = process.env["CI"] === undefined ? [] : [{ name: "phone-safari", use: { ...devices["iPhone 13"] } }];

export default defineConfig({
    testDir: "test/browser",
    fullyParallel: true,
    workers: 4,
    forbidOnly: true,
    reporter: "list",
    use: { baseURL: "http://localhost:4173", contextOptions: { reducedMotion: "reduce" } },
    webServer: { command: "npm run preview -- --port 4173 --strictPort", url: "http://localhost:4173" },
    projects: [
        { name: "computer", use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 800 } } },
        { name: "phone", use: { ...devices["Pixel 7"] } },
        ...safari
    ]
});
