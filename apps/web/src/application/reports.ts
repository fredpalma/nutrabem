import { nutrientsForGrams, resolveGrams } from "@nutrabem/core";
import type { Food, PeriodIqdResult } from "@nutrabem/core";
import { MEALS } from "./types";
import type { AppState } from "./types";
import { datesIn } from "./tracking";
import type { Period } from "./tracking";

/**
 * Relatórios estruturados (CSV/JSON). Funções puras e determinísticas.
 * CSV usa ';' e vírgula decimal (padrão de planilhas pt-BR) e neutraliza
 * injeção de fórmulas (células iniciadas por = + - @).
 */

export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let s = typeof value === "number" ? formatNumber(value) : value;
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function formatNumber(n: number): string {
  return Number.isInteger(n)
    ? String(n)
    : n.toFixed(3).replace(/0+$/, "").replace(/\.$/, "").replace(".", ",");
}

export function toCsv(rows: readonly (readonly (string | number | null | undefined)[])[]): string {
  return `\uFEFF${rows.map((r) => r.map(csvCell).join(";")).join("\r\n")}\r\n`;
}

const MEAL_LABEL = Object.fromEntries(MEALS.map((m) => [m.id, m.label]));

export function diaryCsv(
  state: AppState,
  period: Period,
  foodsById: ReadonlyMap<string, Food>,
): string {
  const header = [
    "data",
    "refeicao",
    "alimento",
    "tabela",
    "versao_tabela",
    "codigo",
    "gramas",
    "energia_kcal",
    "proteina_g",
    "carboidrato_g",
    "lipideos_g",
    "gordura_saturada_g",
    "fibra_g",
    "sodio_mg",
    "gord_aa_kcal",
    "grupos_iqd",
  ];
  const dates = new Set(datesIn(period));
  const rows = state.entries
    .filter((e) => dates.has(e.date))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .flatMap((e) => {
      const food = foodsById.get(e.foodId);
      if (!food) return [];
      const g = resolveGrams(food, e.quantity);
      const n = nutrientsForGrams(food.nutrients, g);
      return [
        [
          e.date,
          MEAL_LABEL[e.meal] ?? e.meal,
          food.name,
          food.source.table,
          food.source.version,
          food.source.code ?? food.id,
          g,
          n.energyKcal,
          n.proteinG,
          n.carbohydrateG,
          n.totalFatG,
          n.saturatedFatG,
          n.fiberG,
          n.sodiumMg,
          n.sofaasKcal,
          food.allocations.map((a) => `${a.group}:${a.energyShare}`).join("|"),
        ],
      ];
    });
  return toCsv([header, ...rows]);
}

export function iqdDailyCsv(result: PeriodIqdResult): string {
  const first = result.daily.find((d) => d.result.status === "ok")?.result;
  const ids = first?.status === "ok" ? first.components.map((c) => c.id) : [];
  const header = ["data", "status", "energia_kcal", "iqd_total", ...ids];
  const rows = result.daily.map((d) =>
    d.result.status === "ok"
      ? [
          d.date,
          "ok",
          d.result.totalKcal,
          d.result.totalScore,
          ...d.result.components.map((c) => c.score),
        ]
      : [d.date, "sem_registro", null, null, ...ids.map(() => null)],
  );
  return toCsv([header, ...rows]);
}

export interface ReportJson {
  readonly format: "nutrabem-relatorio@1";
  readonly generatedAt: string;
  readonly period: Period;
  readonly engineVersion: string;
  readonly parameters: { readonly id: string; readonly version: string };
  readonly daysInPeriod: number;
  readonly daysWithIntake: number;
  readonly pooled: unknown;
  readonly meanOfDailyScores: number | null;
  readonly daily: readonly {
    readonly date: string;
    readonly totalScore: number | null;
    readonly totalKcal: number | null;
  }[];
  /** Fontes de dados (referência, versão, checksum) usadas no cálculo. */
  readonly dataSources: readonly unknown[];
}

/** JSON sem nomes ou identificadores pessoais: apenas dados de consumo agregados. */
export function reportJson(
  result: PeriodIqdResult,
  period: Period,
  generatedAt: Date,
  dataSources: readonly unknown[] = [],
): ReportJson {
  const p = result.pooled;
  return {
    format: "nutrabem-relatorio@1",
    generatedAt: generatedAt.toISOString(),
    period,
    engineVersion: p.engineVersion,
    parameters: { id: p.parametersId, version: p.parametersVersion },
    daysInPeriod: result.daysInPeriod,
    daysWithIntake: result.daysWithIntake,
    pooled:
      p.status === "ok"
        ? {
            totalScore: p.totalScore,
            totalKcal: p.totalKcal,
            components: p.components,
            legumeReallocation: p.legumeReallocation,
          }
        : { status: p.status },
    meanOfDailyScores: result.meanOfDailyScores,
    daily: result.daily.map((d) => ({
      date: d.date,
      totalScore: d.result.status === "ok" ? d.result.totalScore : null,
      totalKcal: d.result.status === "ok" ? d.result.totalKcal : null,
    })),
    dataSources,
  };
}
