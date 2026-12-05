import { computeIqd } from "./engine";
import type { IqdResult } from "./engine";
import type { IqdParameters } from "./parameters";
import type { IntakeItem } from "../nutrition/types";

export interface DayIntake {
  /** Data AAAA-MM-DD. */
  readonly date: string;
  readonly items: readonly IntakeItem[];
}

export interface PeriodIqdResult {
  /** Dias com energia registrada (dias vazios não entram no cálculo). */
  readonly daysWithIntake: number;
  readonly daysInPeriod: number;
  /**
   * IQD do consumo agregado do período (razão das médias): soma das porções e nutrientes
   * de todos os dias ÷ energia total. É o método recomendado para aproximar o consumo
   * habitual quando há vários dias de registro.
   */
  readonly pooled: IqdResult;
  /** Média aritmética dos escores diários (apenas dias com energia). */
  readonly meanOfDailyScores: number | null;
  readonly daily: readonly { readonly date: string; readonly result: IqdResult }[];
}

/**
 * IQD-R de um período. Dias sem energia são ignorados no agregado e na média,
 * mas contados em `daysInPeriod` para transparência.
 */
export function computeIqdForPeriod(
  days: readonly DayIntake[],
  params: IqdParameters,
): PeriodIqdResult {
  const daily = days.map((d) => ({ date: d.date, result: computeIqd(d.items, params) }));
  const withIntake = daily.filter((d) => d.result.status === "ok");
  const pooledItems = days
    .filter((_, i) => daily[i]?.result.status === "ok")
    .flatMap((d) => d.items);
  const scores = withIntake.map((d) => (d.result.status === "ok" ? d.result.totalScore : 0));
  return {
    daysWithIntake: withIntake.length,
    daysInPeriod: days.length,
    pooled: computeIqd(pooledItems, params),
    meanOfDailyScores: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
    daily,
  };
}
