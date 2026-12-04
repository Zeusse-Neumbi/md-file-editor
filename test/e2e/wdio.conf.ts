import { mkdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { browser } from "@wdio/globals";

const CONFIG_DIR = dirname(fileURLToPath(import.meta.url));
const SCREENSHOT_DIR = join(CONFIG_DIR, "screenshots");

mkdirSync(SCREENSHOT_DIR, { recursive: true });

export const config = {
  runner: "local",
  specs: [join(CONFIG_DIR, "*.e2e.ts")],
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
  // Browser mode drives headless Chrome; Xvfb's xvfb-run wrapper breaks the
  // worker IPC channel on Ubuntu 26.04 (webdriverio/webdriverio#15685).
  autoXvfb: false,
  waitforTimeout: 10_000,
  tsConfigPath: join(CONFIG_DIR, "tsconfig.json"),
  afterTest: async (
    test: { title: string; file?: string },
    _context: unknown,
    result: { error?: Error },
  ) => {
    if (!result.error) return;

    const spec = test.file ? basename(test.file, ".e2e.ts") : "spec";
    const name = `${spec}-${test.title}`.replace(/[^a-z0-9]+/gi, "-").toLowerCase();

    try {
      await browser.saveScreenshot(join(SCREENSHOT_DIR, `${name}.png`));
    } catch (error) {
      console.error(`[e2e] could not save failure screenshot: ${String(error)}`);
    }
  },
};
