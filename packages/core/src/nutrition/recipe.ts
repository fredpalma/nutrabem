import { DomainError } from "../shared/errors";
import { isFiniteNonNegative } from "../shared/math";
import { nutrientsForGrams, validateAllocations } from "./portions";
import type { Food, FoodGroup, GroupAllocation, NutrientsPer100g } from "./types";

export interface RecipeIngredientInput {
  readonly food: Food;
  /** Gramas cruas (ou como pesadas) do ingrediente na receita inteira. */
  readonly grams: number;
}

export interface RecipeInput {
  readonly id: string;
  readonly name: string;
  readonly ingredients: readonly RecipeIngredientInput[];
  /**
   * Peso final da preparação pronta (g). Se omitido, usa a soma dos ingredientes
   * (sem perda/ganho de água na cocção).
   */
  readonly yieldGrams?: number;
  readonly measures?: Food["measures"];
}

const KEYS: readonly (keyof NutrientsPer100g)[] = [
  "energyKcal",
  "proteinG",
  "carbohydrateG",
  "totalFatG",
  "saturatedFatG",
  "fiberG",
  "sodiumMg",
  "sofaasKcal",
];

/**
 * Deriva um alimento (por 100 g da preparação pronta) a partir dos ingredientes.
 * A energia de cada grupo é somada a partir dos ingredientes, e a justificativa
 * de agrupamento lista os ingredientes que contribuíram — mantendo a transparência.
 * Nutrientes são conservados na cocção (fatores de retenção: fase futura).
 */
export function deriveRecipeFood(recipe: RecipeInput): Food {
  if (recipe.ingredients.length === 0) {
    throw new DomainError("INVALID_QUANTITY", "A receita precisa de ao menos um ingrediente.");
  }
  const rawGrams = recipe.ingredients.reduce((s, i) => s + i.grams, 0);
  const yieldGrams = recipe.yieldGrams ?? rawGrams;
  if (!recipe.ingredients.every((i) => isFiniteNonNegative(i.grams)) || !(yieldGrams > 0)) {
    throw new DomainError(
      "INVALID_QUANTITY",
      "Gramas dos ingredientes e rendimento devem ser > 0.",
    );
  }

  const totals = Object.fromEntries(KEYS.map((k) => [k, 0])) as Record<
    keyof NutrientsPer100g,
    number
  >;
  const groupKcal = new Map<FoodGroup, { kcal: number; from: Set<string> }>();

  for (const ing of recipe.ingredients) {
    validateAllocations(ing.food);
    const n = nutrientsForGrams(ing.food.nutrients, ing.grams);
    for (const k of KEYS) totals[k] += n[k];
    for (const a of ing.food.allocations) {
      const entry = groupKcal.get(a.group) ?? { kcal: 0, from: new Set<string>() };
      entry.kcal += n.energyKcal * a.energyShare;
      entry.from.add(ing.food.name);
      groupKcal.set(a.group, entry);
    }
  }

  const factor = 100 / yieldGrams;
  const nutrients = Object.fromEntries(KEYS.map((k) => [k, totals[k] * factor])) as Record<
    keyof NutrientsPer100g,
    number
  >;

  const allocations: GroupAllocation[] =
    totals.energyKcal > 0
      ? [...groupKcal.entries()]
          .filter(([, v]) => v.kcal > 0)
          .map(([group, v]) => ({
            group,
            energyShare: Math.min(1, v.kcal / totals.energyKcal),
            rationale: `Receita: energia vinda de ${[...v.from].join(", ")}.`,
          }))
      : [];

  return {
    id: recipe.id,
    name: recipe.name,
    source: { table: "RECEITA", version: "1" },
    nutrients,
    allocations,
    measures: recipe.measures ?? [],
  };
}
