import { DomainError } from "../shared/errors";
import { isFiniteNonNegative } from "../shared/math";
import type { Food, FoodGroup, NutrientsPer100g, Quantity } from "./types";

const ALLOCATION_TOLERANCE = 1e-9;

/** Converte uma quantidade registrada (g, ml ou medida caseira) em gramas. */
export function resolveGrams(food: Food, quantity: Quantity): number {
  if (!isFiniteNonNegative(quantity.amount)) {
    throw new DomainError("INVALID_QUANTITY", "Quantidade deve ser um número finito ≥ 0.");
  }
  switch (quantity.unit) {
    case "g":
      return quantity.amount;
    case "ml": {
      if (food.densityGPerMl === undefined) {
        throw new DomainError(
          "MISSING_DENSITY",
          `O alimento "${food.name}" não tem densidade cadastrada para registro em ml.`,
        );
      }
      return quantity.amount * food.densityGPerMl;
    }
    case "measure": {
      const measure = food.measures.find((m) => m.id === quantity.measureId);
      if (!measure) {
        throw new DomainError(
          "UNKNOWN_MEASURE",
          `Medida "${quantity.measureId}" não cadastrada para "${food.name}".`,
        );
      }
      return quantity.amount * measure.grams;
    }
  }
}

/** Escala a composição por 100 g para a quantidade consumida (em gramas). */
export function nutrientsForGrams(per100g: NutrientsPer100g, grams: number): NutrientsPer100g {
  if (!isFiniteNonNegative(grams)) {
    throw new DomainError("INVALID_QUANTITY", "Gramas devem ser um número finito ≥ 0.");
  }
  const f = grams / 100;
  return {
    energyKcal: per100g.energyKcal * f,
    proteinG: per100g.proteinG * f,
    carbohydrateG: per100g.carbohydrateG * f,
    totalFatG: per100g.totalFatG * f,
    saturatedFatG: per100g.saturatedFatG * f,
    fiberG: per100g.fiberG * f,
    sodiumMg: per100g.sodiumMg * f,
    sofaasKcal: per100g.sofaasKcal * f,
  };
}

/**
 * Valida a alocação de grupos de um alimento: frações em (0,1], sem grupos
 * repetidos, soma ≤ 1. A energia não alocada (ex.: açúcar) não conta para
 * componentes de adequação, mas entra no total energético.
 */
export function validateAllocations(food: Food): void {
  const seen = new Set<FoodGroup>();
  let sum = 0;
  for (const a of food.allocations) {
    if (!(Number.isFinite(a.energyShare) && a.energyShare > 0 && a.energyShare <= 1)) {
      throw new DomainError(
        "INVALID_ALLOCATION",
        `Fração inválida em "${food.name}" (${a.group}).`,
      );
    }
    if (seen.has(a.group)) {
      throw new DomainError("INVALID_ALLOCATION", `Grupo repetido em "${food.name}" (${a.group}).`);
    }
    seen.add(a.group);
    sum += a.energyShare;
  }
  if (sum > 1 + ALLOCATION_TOLERANCE) {
    throw new DomainError("INVALID_ALLOCATION", `Alocações de "${food.name}" somam mais de 100%.`);
  }
}

/** Porções = kcal atribuídas ao grupo ÷ kcal de 1 porção do grupo. */
export function kcalToPortions(kcal: number, kcalPerPortion: number): number {
  if (!(kcalPerPortion > 0)) {
    throw new DomainError("INVALID_PARAMETERS", "kcal por porção deve ser > 0.");
  }
  return kcal / kcalPerPortion;
}

/** Densidade por 1.000 kcal da dieta. Retorna 0 quando não há energia. */
export function per1000Kcal(amount: number, totalKcal: number): number {
  return totalKcal > 0 ? amount / (totalKcal / 1000) : 0;
}
