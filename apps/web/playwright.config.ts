import { defineConfig, devices } from "@playwright/test";

/**
 * Auditoria de acessibilidade (WCAG 2.2 AA) com axe no app compilado, em modo local
 * (sem banco). Rode `pnpm build` antes. Em ambientes com Chromium já instalado fora do
 * Playwright, defina PLAYWRIGHT_CHROMIUM_PATH.
 */
const port = Number(process.env.E2E_PORT ?? 3210);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "off",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm exec next start -p ${port} -H 127.0.0.1`,
    url: `http://127.0.0.1:${port}/api/saude`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
});
