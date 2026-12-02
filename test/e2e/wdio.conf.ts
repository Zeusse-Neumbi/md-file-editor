import { mkdirSync } from "node:fs";
import { browser } from "@wdio/globals";

const SCREENSHOT_DIR = "test/e2e/screenshots";
mkdirSync(SCREENSHOT_DIR, { recursive: true });

export const config = {
  runner: "local",
  specs: ["./*.e2e.ts"],
  maxInstances: 1,
  capabilities: [
    {
      browserName: "tauri",
      "goog:chromeOptions": {
        args: ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage"],
      },
    },
  ],
  services: [
    [
      "@wdio/tauri-service",
      {
        mode: "browser",
        devServerUrl: "http://localhost:1420",
        devServer: "npm run dev",
        clearMocks: true,
      },
    ],
  ],
  framework: "mocha",
  mochaOpts: {
    ui: "bdd",
    timeout: 60_000,
  },
  reporters: ["spec"],
  logLevel: "error",
  waitforTimeout: 10_000,
  tsConfigPath: "./tsconfig.json",
  afterTest: async (test: { title: string }, _context: unknown, { error }: { error?: Error }) => {
    if (!error) return;
    const name = test.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    await browser.saveScreenshot(`${SCREENSHOT_DIR}/${name}.png`);
  },
};
