import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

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

const PREFIXES = ["", "/en", "/es"];

test.describe("auditoria WCAG AA (axe)", () => {
  for (const prefix of PREFIXES) {
    for (const path of PAGES) {
      const url = prefix && path === "/" ? prefix : `${prefix}${path}`;
      test(`página ${url}`, async ({ page }) => {
        await page.goto(url);
        await page.locator("main").first().waitFor();
        await expectNoAxeViolations(page, url);
      });
    }
  }

  test("diário com itens registrados", async ({ page }) => {
    await page.goto("/diario?data=2026-12-05");
    const almoco = page.getByRole("region", { name: "Almoço" });
    await almoco.getByLabel(/Adicionar alimento em Almoço/).fill("feijao");
    await almoco.getByRole("button", { name: "+ Feijão, carioca, cozido" }).click();
    await expect(almoco.getByLabel("Quantidade de Feijão, carioca, cozido")).toBeVisible();
    await expectNoAxeViolations(page, "diário com itens");
    await page.goto("/iqd");
    await page.locator("main").first().waitFor();
    await expectNoAxeViolations(page, "IQD com itens");
    await page.goto("/en/iqd");
    await page.locator("main").first().waitFor();
    await expectNoAxeViolations(page, "IQD com itens (en)");
  });

  test("navegação só por teclado alcança o conteúdo principal", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.locator(":focus");
    await expect(skip).toBeVisible();
    await expect(skip).toHaveAttribute("href", "#conteudo");
  });
});
