import { deriveRecipeFood } from "@nutrabem/core";
import type { Food } from "@nutrabem/core";
import type { RecipeDef } from "./types";

export interface Catalog {
  readonly foods: readonly Food[];
  readonly byId: ReadonlyMap<string, Food>;
}

/**
 * Catálogo = base de composição + receitas do usuário (derivadas por ingredientes).
 * Receitas só usam alimentos da base (sem receitas aninhadas, evitando ciclos).
 */
export function buildCatalog(base: readonly Food[], recipes: readonly RecipeDef[]): Catalog {
  const baseById = new Map(base.map((f) => [f.id, f]));
  const recipeFoods = recipes.flatMap((r) => {
    const ingredients = r.ingredients.flatMap((i) => {
      const food = baseById.get(i.foodId);
      return food ? [{ food, grams: i.grams }] : [];
    });
    if (ingredients.length === 0) return [];
    try {
      return [
        deriveRecipeFood({
          id: r.id,
          name: `${r.name} (receita)`,
          ingredients,
          ...(r.yieldGrams ? { yieldGrams: r.yieldGrams } : {}),
          measures: r.portionGrams
            ? [{ id: "porcao", label: "porção", grams: r.portionGrams }]
            : [],
        }),
      ];
    } catch {
      return [];
    }
  });
  const foods = [...base, ...recipeFoods];
  return { foods, byId: new Map(foods.map((f) => [f.id, f])) };
}
