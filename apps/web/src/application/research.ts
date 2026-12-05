import { computeIqd, IQD_R_2011, nutrientsForGrams, resolveGrams, roundTo } from "@nutrabem/core";
import type { Food, IqdParameters, NutrientsPer100g } from "@nutrabem/core";
import { entriesFor, shiftDate, toIntakeItems } from "./diary";
import { bmiFor } from "./profile";
import type { AppState, IsoDate } from "./types";

/**
 * Dados para pesquisa e acompanhamento profissional, calculados só pelo motor
 * determinístico. Minimização: nada de e-mail, nome, id interno, peso ou altura brutos;
 * o perfil vira faixa etária e classificação de IMC.
 */
export interface DayRow {
  readonly date: IsoDate;
  /** Dia do estudo (1 = data de entrada). */
  readonly studyDay: number;
  readonly status: "ok" | "sem_registro";
  readonly items: number;
  readonly nutrients: NutrientsPer100g | null;
  readonly iqdTotal: number | null;
  readonly components: Readonly<Record<string, number>> | null;
}

export interface ParticipantProfile {
  readonly sex: "feminino" | "masculino" | null;
  readonly ageBand: string | null;
  readonly bmiCategory: string | null;
}

export function ageBand(age: number | undefined): string | null {
  if (age === undefined || !Number.isFinite(age)) return null;
  if (age < 18) return "<18";
  if (age >= 80) return "80+";
  const lo = Math.floor(age / 10) * 10;
  return age < 20 ? "18-19" : `${lo}-${lo + 9}`;
}

export function participantProfile(state: AppState): ParticipantProfile {
  const bmi = bmiFor(state.profile);
  return {
    sex: state.profile.sex ?? null,
    ageBand: ageBand(state.profile.ageYears),
    bmiCategory: bmi?.category ?? null,
  };
}

const ZERO: NutrientsPer100g = {
  energyKcal: 0,
  proteinG: 0,
  carbohydrateG: 0,
  totalFatG: 0,
  saturatedFatG: 0,
  fiberG: 0,
  sodiumMg: 0,
  sofaasKcal: 0,
};

function round(n: NutrientsPer100g): NutrientsPer100g {
  const r = (v: number) => roundTo(v, 1);
  return {
    energyKcal: r(n.energyKcal),
    proteinG: r(n.proteinG),
    carbohydrateG: r(n.carbohydrateG),
    totalFatG: r(n.totalFatG),
    saturatedFatG: r(n.saturatedFatG),
    fiberG: r(n.fiberG),
    sodiumMg: r(n.sodiumMg),
    sofaasKcal: r(n.sofaasKcal),
  };
}

export function dayRows(
  state: AppState,
  from: IsoDate,
  to: IsoDate,
  foodsById: ReadonlyMap<string, Food>,
  params: IqdParameters = IQD_R_2011,
): DayRow[] {
  const dates: IsoDate[] = [];
  // Limite de 10 anos por participante, para evitar laços enormes por datas inválidas.
  for (let d = from; d <= to && dates.length < 3660; d = shiftDate(d, 1)) dates.push(d);
  return dates.map((date, i) => {
    const items = toIntakeItems(entriesFor(state, date), foodsById);
    const result = computeIqd(items, params);
    if (items.length === 0 || result.status !== "ok") {
      return {
        date,
        studyDay: i + 1,
        status: "sem_registro" as const,
        items: items.length,
        nutrients: null,
        iqdTotal: null,
        components: null,
      };
    }
    const totals = items.reduce((acc, it) => {
      const n = nutrientsForGrams(it.food.nutrients, resolveGrams(it.food, it.quantity));
      return {
        energyKcal: acc.energyKcal + n.energyKcal,
        proteinG: acc.proteinG + n.proteinG,
        carbohydrateG: acc.carbohydrateG + n.carbohydrateG,
        totalFatG: acc.totalFatG + n.totalFatG,
        saturatedFatG: acc.saturatedFatG + n.saturatedFatG,
        fiberG: acc.fiberG + n.fiberG,
        sodiumMg: acc.sodiumMg + n.sodiumMg,
        sofaasKcal: acc.sofaasKcal + n.sofaasKcal,
      };
    }, ZERO);
    return {
      date,
      studyDay: i + 1,
      status: "ok" as const,
      items: items.length,
      nutrients: round(totals),
      iqdTotal: roundTo(result.totalScore, 2),
      components: Object.fromEntries(result.components.map((c) => [c.id, roundTo(c.score, 2)])),
    };
  });
}

export const NUTRIENT_COLUMNS: readonly [keyof NutrientsPer100g, string][] = [
  ["energyKcal", "energia_kcal"],
  ["proteinG", "proteina_g"],
  ["carbohydrateG", "carboidrato_g"],
  ["totalFatG", "lipidios_g"],
  ["saturatedFatG", "gord_saturada_g"],
  ["fiberG", "fibra_g"],
  ["sodiumMg", "sodio_mg"],
  ["sofaasKcal", "gord_aa_kcal"],
];

export const IQD_COMPONENT_IDS: readonly string[] = IQD_R_2011.components.map((c) => c.id);
