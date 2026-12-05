import { DomainError } from "../shared/errors";
import { lerp } from "../shared/math";
import {
  kcalToPortions,
  nutrientsForGrams,
  per1000Kcal,
  resolveGrams,
  validateAllocations,
} from "../nutrition/portions";
import { FOOD_GROUPS } from "../nutrition/types";
import type { FoodGroup, IntakeItem, NutrientsPer100g } from "../nutrition/types";
import { MODERATION_METRIC_UNIT } from "./parameters";
import type {
  AdequacyComponentParams,
  IqdComponentId,
  IqdParameters,
  ModerationComponentParams,
  ModerationMetric,
} from "./parameters";

/** Versão do algoritmo. Incrementar a cada mudança de lógica (não de parâmetro). */
export const IQD_ENGINE_VERSION = "1.0.0";

export interface ItemGroupTrace {
  readonly group: FoodGroup;
  readonly kcal: number;
  readonly portions: number;
  readonly rationale: string;
}

/** Rastro auditável de um item: quanto contribuiu e para quais grupos. */
export interface ItemTrace {
  readonly itemId: string;
  readonly foodId: string;
  readonly foodName: string;
  readonly grams: number;
  readonly nutrients: NutrientsPer100g;
  readonly groups: readonly ItemGroupTrace[];
  /** kcal do item que não entrou em nenhum grupo de adequação (ex.: açúcar). */
  readonly unallocatedKcal: number;
}

export interface ComponentResult {
  readonly id: IqdComponentId;
  readonly label: string;
  readonly kind: "adequacao" | "moderacao";
  readonly maxScore: number;
  readonly score: number;
  /** Valor observado: porções/1.000 kcal (adequação), %VET ou g/1.000 kcal (moderação). */
  readonly observed: number;
  readonly unit: "porções/1000kcal" | "%VET" | "g/1000kcal";
  /** Referência para pontuação máxima (alvo de adequação ou limite de moderação). */
  readonly reference: number;
  /** Porções absolutas no dia (apenas adequação). */
  readonly portions?: number;
}

export interface LegumeReallocation {
  readonly legumeKcal: number;
  readonly usedForMeatKcal: number;
  readonly excessKcal: number;
  readonly excessAsVegetablePortions: number;
}

export type IqdResult =
  | {
      readonly status: "ok";
      readonly totalScore: number;
      readonly maxScore: number;
      readonly totalKcal: number;
      readonly components: readonly ComponentResult[];
      readonly items: readonly ItemTrace[];
      readonly legumeReallocation: LegumeReallocation;
      readonly engineVersion: string;
      readonly parametersId: string;
      readonly parametersVersion: string;
    }
  | {
      readonly status: "sem_energia";
      readonly reason: string;
      readonly items: readonly ItemTrace[];
      readonly engineVersion: string;
      readonly parametersId: string;
      readonly parametersVersion: string;
    };

const ZERO_NUTRIENTS: NutrientsPer100g = {
  energyKcal: 0,
  proteinG: 0,
  carbohydrateG: 0,
  totalFatG: 0,
  saturatedFatG: 0,
  fiberG: 0,
  sodiumMg: 0,
  sofaasKcal: 0,
};

function sumNutrients(a: NutrientsPer100g, b: NutrientsPer100g): NutrientsPer100g {
  return {
    energyKcal: a.energyKcal + b.energyKcal,
    proteinG: a.proteinG + b.proteinG,
    carbohydrateG: a.carbohydrateG + b.carbohydrateG,
    totalFatG: a.totalFatG + b.totalFatG,
    saturatedFatG: a.saturatedFatG + b.saturatedFatG,
    fiberG: a.fiberG + b.fiberG,
    sodiumMg: a.sodiumMg + b.sodiumMg,
    sofaasKcal: a.sofaasKcal + b.sofaasKcal,
  };
}

/** Pontuação proporcional: max × min(1, observado/alvo). */
export function scoreAdequacy(observedPer1000: number, p: AdequacyComponentParams): number {
  const target = p.targetPer1000Kcal.value;
  if (observedPer1000 <= 0) return 0;
  return p.maxScore * Math.min(1, observedPer1000 / target);
}

/**
 * Pontuação de moderação, linear por trechos:
 * ≤ best → máximo; ≥ worst → 0; com ponto intermediário opcional.
 */
export function scoreModeration(observed: number, p: ModerationComponentParams): number {
  const best = p.best.value;
  const worst = p.worst.value;
  if (observed <= best) return p.maxScore;
  if (observed >= worst) return 0;
  if (p.intermediate) {
    const mid = p.intermediate.at.value;
    return observed <= mid
      ? lerp(observed, best, p.maxScore, mid, p.intermediate.score)
      : lerp(observed, mid, p.intermediate.score, worst, 0);
  }
  return lerp(observed, best, p.maxScore, worst, 0);
}

/** Garante coerência dos parâmetros (ex.: soma dos máximos = 100). */
export function validateParameters(params: IqdParameters): void {
  const total = params.components.reduce((s, c) => s + c.maxScore, 0);
  if (Math.abs(total - 100) > 1e-9) {
    throw new DomainError("INVALID_PARAMETERS", `Soma dos máximos deve ser 100 (obtido ${total}).`);
  }
  for (const c of params.components) {
    if (c.kind === "adequacao" && !(c.targetPer1000Kcal.value > 0)) {
      throw new DomainError("INVALID_PARAMETERS", `Alvo inválido em ${c.id}.`);
    }
    if (c.kind === "moderacao") {
      const mid = c.intermediate?.at.value;
      const ordered =
        c.best.value < c.worst.value &&
        (mid === undefined || (mid > c.best.value && mid < c.worst.value));
      if (!ordered) {
        throw new DomainError("INVALID_PARAMETERS", `Limites fora de ordem em ${c.id}.`);
      }
    }
  }
}

function traceItem(item: IntakeItem, params: IqdParameters): ItemTrace {
  validateAllocations(item.food);
  const grams = resolveGrams(item.food, item.quantity);
  const nutrients = nutrientsForGrams(item.food.nutrients, grams);
  const groups = item.food.allocations.map((a) => {
    const kcal = nutrients.energyKcal * a.energyShare;
    return {
      group: a.group,
      kcal,
      portions: kcalToPortions(kcal, params.kcalPerPortion[a.group].value),
      rationale: a.rationale,
    };
  });
  const allocated = groups.reduce((s, g) => s + g.kcal, 0);
  return {
    itemId: item.id,
    foodId: item.food.id,
    foodName: item.food.name,
    grams,
    nutrients,
    groups,
    unallocatedKcal: Math.max(0, nutrients.energyKcal - allocated),
  };
}

/**
 * Calcula o IQD-R de um conjunto de itens (tipicamente um dia de consumo).
 * Função pura e determinística: mesma entrada + mesmos parâmetros ⇒ mesmo resultado.
 */
export function computeIqd(items: readonly IntakeItem[], params: IqdParameters): IqdResult {
  validateParameters(params);
  const traces = items.map((i) => traceItem(i, params));
  const meta = {
    engineVersion: IQD_ENGINE_VERSION,
    parametersId: params.id,
    parametersVersion: params.version,
  };

  const totals = traces.reduce((acc, t) => sumNutrients(acc, t.nutrients), ZERO_NUTRIENTS);
  const totalKcal = totals.energyKcal;
  if (!(totalKcal > 0)) {
    return {
      status: "sem_energia",
      reason: "Nenhuma energia registrada: o IQD é calculado por 1.000 kcal.",
      items: traces,
      ...meta,
    };
  }

  const kcalByGroup = Object.fromEntries(FOOD_GROUPS.map((g) => [g, 0])) as Record<
    FoodGroup,
    number
  >;
  for (const t of traces) for (const g of t.groups) kcalByGroup[g.group] += g.kcal;

  const portion = (g: FoodGroup): number =>
    kcalToPortions(kcalByGroup[g], params.kcalPerPortion[g].value);

  // Regra das leguminosas: completam carnes até o máximo; excedente vai para vegetais.
  const meatParams = params.components.find(
    (c): c is AdequacyComponentParams =>
      c.id === "CARNES_OVOS_LEGUMINOSAS" && c.kind === "adequacao",
  );
  const meatKcalPerPortion = params.kcalPerPortion.CARNE_OVO.value;
  const meatTargetKcal = meatParams
    ? meatParams.targetPer1000Kcal.value * meatKcalPerPortion * (totalKcal / 1000)
    : 0;
  const legumeKcal = kcalByGroup.LEGUMINOSA;
  const usedForMeatKcal = params.legumeRule.enabled
    ? Math.min(legumeKcal, Math.max(0, meatTargetKcal - kcalByGroup.CARNE_OVO))
    : legumeKcal;
  const excessKcal = legumeKcal - usedForMeatKcal;
  const excessAsVegetablePortions = params.legumeRule.enabled
    ? kcalToPortions(excessKcal, params.legumeRule.legumeExcessKcalPerVegetablePortion.value)
    : 0;

  const portionsByComponent: Partial<Record<IqdComponentId, number>> = {
    FRUTAS_TOTAIS: portion("FRUTA_INTEIRA") + portion("SUCO_FRUTA_NATURAL"),
    FRUTAS_INTEGRAIS: portion("FRUTA_INTEIRA"),
    VEGETAIS_TOTAIS:
      portion("HORTALICA_VERDE_ESCURA_ALARANJADA") +
      portion("HORTALICA_OUTRA") +
      excessAsVegetablePortions,
    VEGETAIS_VERDE_ESCUROS_ALARANJADOS_LEGUMINOSAS:
      portion("HORTALICA_VERDE_ESCURA_ALARANJADA") + excessAsVegetablePortions,
    CEREAIS_TOTAIS: portion("CEREAL_INTEGRAL") + portion("CEREAL_RAIZ_TUBERCULO"),
    CEREAIS_INTEGRAIS: portion("CEREAL_INTEGRAL"),
    LEITE_DERIVADOS: portion("LEITE_DERIVADOS"),
    CARNES_OVOS_LEGUMINOSAS: kcalToPortions(
      kcalByGroup.CARNE_OVO + usedForMeatKcal,
      meatKcalPerPortion,
    ),
    OLEOS: portion("OLEO_OLEAGINOSA"),
  };

  const moderationObserved: Readonly<Record<ModerationMetric, number>> = {
    SATURATED_FAT_PCT_ENERGY: ((totals.saturatedFatG * 9) / totalKcal) * 100,
    SODIUM_G_PER_1000KCAL: per1000Kcal(totals.sodiumMg / 1000, totalKcal),
    SOFAAS_PCT_ENERGY: (totals.sofaasKcal / totalKcal) * 100,
  };

  const components: ComponentResult[] = params.components.map((c) => {
    if (c.kind === "adequacao") {
      const portions = portionsByComponent[c.id];
      if (portions === undefined) {
        throw new DomainError(
          "INVALID_PARAMETERS",
          `Componente de adequação desconhecido: ${c.id}.`,
        );
      }
      const observed = per1000Kcal(portions, totalKcal);
      return {
        id: c.id,
        label: c.label,
        kind: c.kind,
        maxScore: c.maxScore,
        score: scoreAdequacy(observed, c),
        observed,
        unit: "porções/1000kcal",
        reference: c.targetPer1000Kcal.value,
        portions,
      };
    }
    const observed = moderationObserved[c.metric];
    return {
      id: c.id,
      label: c.label,
      kind: c.kind,
      maxScore: c.maxScore,
      score: scoreModeration(observed, c),
      observed,
      unit: MODERATION_METRIC_UNIT[c.metric],
      reference: c.best.value,
    };
  });

  return {
    status: "ok",
    totalScore: components.reduce((s, c) => s + c.score, 0),
    maxScore: components.reduce((s, c) => s + c.maxScore, 0),
    totalKcal,
    components,
    items: traces,
    legumeReallocation: { legumeKcal, usedForMeatKcal, excessKcal, excessAsVegetablePortions },
    ...meta,
  };
}
