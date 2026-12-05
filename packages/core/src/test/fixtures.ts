import type { Food, FoodGroup, IntakeItem, NutrientsPer100g } from "../nutrition/types";

/**
 * Alimentos SINTÉTICOS para teste: valores redondos escolhidos para permitir
 * cálculo manual. Não representam composição real de nenhum alimento.
 */
export function syntheticFood(
  id: string,
  energyKcal: number,
  group: FoodGroup | null,
  extra: Partial<NutrientsPer100g> = {},
  more: Partial<Pick<Food, "measures" | "densityGPerMl">> = {},
): Food {
  return {
    id,
    name: `Sintético ${id}`,
    source: { table: "TESTE", version: "0" },
    nutrients: {
      energyKcal,
      proteinG: 0,
      carbohydrateG: 0,
      totalFatG: 0,
      saturatedFatG: 0,
      fiberG: 0,
      sodiumMg: 0,
      sofaasKcal: 0,
      ...extra,
    },
    allocations: group ? [{ group, energyShare: 1, rationale: `teste: ${group}` }] : [],
    measures: more.measures ?? [],
    ...(more.densityGPerMl !== undefined ? { densityGPerMl: more.densityGPerMl } : {}),
  };
}

/** 100 g de um alimento sintético cuja energia por 100 g = kcal desejada. */
export function item(food: Food, grams = 100): IntakeItem {
  return { id: `${food.id}-${grams}`, food, quantity: { unit: "g", amount: grams } };
}
