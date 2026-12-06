import { expect, test } from "@playwright/test";

test.describe("PWA offline", () => {
  test("tem manifesto instalável", async ({ request }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.ok()).toBe(true);
    const manifest = (await res.json()) as { icons: { sizes: string }[]; start_url: string };
    expect(manifest.start_url).toBe("/diario");
    expect(manifest.icons.map((i) => i.sizes)).toContain("512x512");
    expect((await request.get("/icones/icone-192.png")).ok()).toBe(true);
  });

  test("abre o diário e o IQD sem internet, com os dados do navegador", async ({
    page,
    context,
  }) => {
    await page.goto("/diario?data=2026-12-05");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // Garante que a página já é controlada pelo service worker.
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
      .toBe(true);

    const almoco = page.getByRole("region", { name: "Almoço" });
    await almoco.getByLabel(/Adicionar alimento em Almoço/).fill("banana");
    await almoco.getByRole("button", { name: "+ Banana, prata, crua" }).click();

    await context.setOffline(true);
    await page.reload();
    await expect(
      page.getByRole("region", { name: "Almoço" }).getByLabel("Quantidade de Banana, prata, crua"),
    ).toBeVisible();

    await page.goto("/iqd");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/pagina-que-nunca-abri");
    await expect(page.getByRole("heading", { name: "Você está sem internet" })).toBeVisible();
    await context.setOffline(false);
  });

  test("não guarda respostas da API no cache", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.evaluate(() => fetch("/api/saude").then((r) => r.json()));
    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const key of await caches.keys()) {
        const cache = await caches.open(key);
        for (const req of await cache.keys()) urls.push(new URL(req.url).pathname);
      }
      return urls;
    });
    expect(cached.some((u) => u.startsWith("/api/"))).toBe(false);
    expect(cached).toContain("/diario");
  });
});
