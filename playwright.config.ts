import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 400, height: 880 },
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
    launchOptions: {
      downloadsPath: process.cwd() + "/test-results",
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--enable-unsafe-swiftshader"],
    },
  },
  webServer: {
    command: "python3 -m http.server 4173 --bind 127.0.0.1 --directory out",
    url: "http://127.0.0.1:4173",
    stderr: "ignore",
  },
});
