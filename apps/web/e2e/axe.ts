import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/** WCAG 2.0/2.1/2.2 níveis A e AA. */
export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Falha listando regra, impacto e elementos de cada violação encontrada pelo axe. */
export async function expectNoAxeViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = violations.map((v) => ({
    id: v.id,
    impacto: v.impact,
    alvos: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
  }));
  expect(summary, `Violações WCAG em ${label}`).toEqual([]);
}
