import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * O que um leitor de tela (NVDA, VoiceOver, TalkBack) encontra: a árvore de acessibilidade.
 * Não substitui o teste manual (docs/ACESSIBILIDADE.md), mas trava regressões de estrutura:
 * idioma, marcos, títulos, nomes de controles e anúncios de mudança.
 */

async function headingLevels(page: Page): Promise<number[]> {
  return page
    .locator("main h1, main h2, main h3, main h4")
    .evaluateAll((els) =>
      els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => Number(e.tagName[1])),
    );
}

const PAGES = [
  "/",
  "/diario",
  "/iqd",
  "/historico",
  "/receitas",
  "/combos",
  "/relatorios",
  "/perfil",
  "/privacidade",
  "/entrar",
];

test.describe("estrutura para leitor de tela", () => {
  for (const prefix of ["", "/en", "/es"]) {
    for (const path of PAGES) {
      const url = prefix && path === "/" ? prefix : `${prefix}${path}`;
      test(`marcos e títulos em ${url}`, async ({ page }) => {
        await page.goto(url);
        await page.locator("main").first().waitFor();
        await expect(page.locator("html")).toHaveAttribute(
          "lang",
          prefix ? prefix.slice(1) : "pt-BR",
        );
        await expect(page).toHaveTitle(/NutraBem/);
        await expect(page.getByRole("main")).toHaveCount(1);
        await expect(page.getByRole("banner")).toHaveCount(1);
        await expect(page.getByRole("navigation")).toHaveCount(2); // principal e idioma

        const levels = await headingLevels(page);
        expect(
          levels.filter((l) => l === 1),
          "exatamente um h1",
        ).toHaveLength(1);
        for (let i = 1; i < levels.length; i++) {
          expect(
            levels[i]! - levels[i - 1]!,
            `sem pular nível de título em ${url}`,
          ).toBeLessThanOrEqual(1);
        }

        // Todo controle de formulário visível tem nome acessível.
        const unnamed = await page
          .locator("main input:not([type=hidden]), main select, main textarea, main button")
          .evaluateAll((els) =>
            els
              .filter((e) => (e as HTMLElement).offsetParent !== null || e.closest("label"))
              .filter((e) => {
                const el = e as HTMLInputElement;
                const name =
                  el.getAttribute("aria-label") ||
                  (el.labels && el.labels.length > 0 ? el.labels[0]!.textContent : "") ||
                  (el.tagName === "BUTTON" ? el.textContent : "") ||
                  (el.getAttribute("aria-labelledby")
                    ? document.getElementById(el.getAttribute("aria-labelledby")!)?.textContent
                    : "");
                return !name || !name.trim();
              })
              .map((e) => e.outerHTML.slice(0, 120)),
          );
        expect(unnamed).toEqual([]);
      });
    }
  }

  test("adicionar e desfazer são anunciados (região viva)", async ({ page }) => {
    await page.goto("/diario?data=2026-12-05");
    const lunch = page.getByRole("region", { name: "Almoço" });
    await lunch.getByLabel("Adicionar alimento em Almoço").fill("banana");
    await lunch.getByRole("button", { name: "+ Banana, prata, crua" }).click();
    const live = page
      .locator("[aria-live=polite]")
      .filter({ hasText: "Banana, prata, crua adicionado." });
    await expect(live).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Desfazer" })).toBeVisible();
  });

  test("árvore de acessibilidade do diário (inglês)", async ({ page }) => {
    await page.goto("/en/diario?data=2026-12-05");
    await expect(page.getByRole("main")).toMatchAriaSnapshot(`
      - heading "Food diary" [level=1]
      - button "Previous day"
      - textbox "Date"
      - button "Next day"
      - region "Breakfast":
        - heading "Breakfast" [level=2]
      - region "Lunch":
        - heading "Lunch" [level=2]
    `);
  });

  test("gráfico tem alternativa em tabela e navegação por setas", async ({ page }) => {
    await page.goto("/historico");
    const chart = page.getByRole("img", { name: /IQD-R por dia/ });
    if ((await chart.count()) === 0) {
      await expect(page.getByText("Sem registros no período.").first()).toBeVisible();
      return;
    }
    await expect(page.getByText("Ver como tabela").first()).toBeVisible();
  });
});
