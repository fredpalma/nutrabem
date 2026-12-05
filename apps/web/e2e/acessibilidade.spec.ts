import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/** WCAG 2.0/2.1/2.2 níveis A e AA. */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const PAGES = [
  "/",
  "/diario?data=2026-12-05",
  "/iqd",
  "/historico",
  "/receitas",
  "/combos",
  "/relatorios",
  "/perfil",
  "/privacidade",
  "/offline",
  "/entrar",
  "/recuperar-senha",
  "/redefinir-senha?token=teste",
];

async function audit(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => ({
    id: v.id,
    impacto: v.impact,
    alvos: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
  }));
  expect(summary, `Violações WCAG em ${label}`).toEqual([]);
}

test.describe("auditoria WCAG AA (axe)", () => {
  for (const path of PAGES) {
    test(`página ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.locator("main").first().waitFor();
      await audit(page, path);
    });
  }

  test("diário com itens registrados", async ({ page }) => {
    await page.goto("/diario?data=2026-12-05");
    const almoco = page.getByRole("region", { name: "Almoço" });
    await almoco.getByLabel(/Adicionar alimento em Almoço/).fill("feijao");
    await almoco.getByRole("button", { name: "+ Feijão, carioca, cozido" }).click();
    await expect(almoco.getByLabel("Quantidade de Feijão, carioca, cozido")).toBeVisible();
    await audit(page, "diário com itens");
    await page.goto("/iqd");
    await page.locator("main").first().waitFor();
    await audit(page, "IQD com itens");
  });

  test("navegação só por teclado alcança o conteúdo principal", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toBeVisible();
  });
});
