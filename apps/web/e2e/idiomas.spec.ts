import { expect, test } from "@playwright/test";

test.describe("idiomas", () => {
  test("pt-BR fica sem prefixo e inglês/espanhol têm o lang certo", async ({ page }) => {
    for (const [url, lang, heading] of [
      ["/diario?data=2026-12-05", "pt-BR", "Diário alimentar"],
      ["/en/diario?data=2026-12-05", "en", "Food diary"],
      ["/es/diario?data=2026-12-05", "es", "Diario alimentario"],
    ] as const) {
      await page.goto(url);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    }
  });

  test("o navegador em espanhol vai para /es na primeira visita", async ({ browser }) => {
    const context = await browser.newContext({ locale: "es-AR" });
    const page = await context.newPage();
    await page.goto("/historico");
    await expect(page).toHaveURL(/\/es\/historico$/);
    await context.close();
  });

  test("o seletor troca o idioma, mantém a data e lembra a escolha", async ({ page }) => {
    await page.goto("/diario?data=2026-12-05");
    const languages = page.getByRole("navigation", { name: "Idioma" });
    await languages.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\/diario\?data=2026-12-05$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Food diary");
    // Com a escolha salva, um link sem prefixo volta para o inglês.
    await page.goto("/iqd");
    await expect(page).toHaveURL(/\/en\/iqd$/);
    await page
      .getByRole("navigation", { name: "Language" })
      .getByRole("link", { name: "Português (Brasil)" })
      .click();
    await expect(page).toHaveURL(/\/iqd$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  });

  test("números e datas seguem o idioma", async ({ page }) => {
    await page.goto("/en/diario?data=2026-12-05");
    const lunch = page.getByRole("region", { name: "Lunch" });
    await lunch.getByLabel("Add food to Lunch").fill("feijao");
    await lunch.getByRole("button", { name: "+ Feijão, carioca, cozido" }).click();
    await expect(page.getByRole("status").filter({ hasText: "added." })).toBeVisible();
    await page.goto("/en/historico");
    await expect(page.getByText(/of \d+ days with records/)).toBeVisible();
  });
});
