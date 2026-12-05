import { describe, expect, it } from "vitest";
import { DomainError } from "../shared/errors";
import { syntheticFood } from "../test/fixtures";
import { computeIqd } from "../iqd/engine";
import { IQD_R_2011 } from "../iqd/parameters";
import { deriveRecipeFood } from "./recipe";

describe("deriveRecipeFood", () => {
  const arroz = syntheticFood("arroz", 150, "CEREAL_RAIZ_TUBERCULO", { sodiumMg: 10 });
  const feijao = syntheticFood("feijao", 55, "LEGUMINOSA");
  const oleo = syntheticFood("oleo", 900, "OLEO_OLEAGINOSA", { saturatedFatG: 15 });
  const sal = syntheticFood("sal", 0, null, { sodiumMg: 39000 });

  it("soma nutrientes, aplica rendimento e preserva alocação por grupo", () => {
    const food = deriveRecipeFood({
      id: "baiao",
      name: "Baião",
      ingredients: [
        { food: arroz, grams: 200 }, // 300 kcal
        { food: feijao, grams: 200 }, // 110 kcal
        { food: oleo, grams: 10 }, // 90 kcal
        { food: sal, grams: 2 }, // 780 mg sódio
      ],
      yieldGrams: 500,
    });
    // total 500 kcal em 500 g → 100 kcal/100 g
    expect(food.nutrients.energyKcal).toBeCloseTo(100, 10);
    expect(food.nutrients.sodiumMg).toBeCloseTo((20 + 780) / 5, 10);
    const share = Object.fromEntries(food.allocations.map((a) => [a.group, a.energyShare]));
    expect(share["CEREAL_RAIZ_TUBERCULO"]).toBeCloseTo(0.6, 10);
    expect(share["LEGUMINOSA"]).toBeCloseTo(0.22, 10);
    expect(share["OLEO_OLEAGINOSA"]).toBeCloseTo(0.18, 10);
    expect(food.allocations[0]?.rationale).toContain("Sintético arroz");
  });

  it("IQD de 100% da receita = IQD dos ingredientes separados", () => {
    const ingredients = [
      { food: arroz, grams: 200 },
      { food: feijao, grams: 100 },
      { food: oleo, grams: 5 },
    ];
    const recipe = deriveRecipeFood({ id: "r", name: "R", ingredients, yieldGrams: 400 });
    const asRecipe = computeIqd(
      [{ id: "1", food: recipe, quantity: { unit: "g", amount: 400 } }],
      IQD_R_2011,
    );
    const asParts = computeIqd(
      ingredients.map((i, n) => ({
        id: `${n}`,
        food: i.food,
        quantity: { unit: "g" as const, amount: i.grams },
      })),
      IQD_R_2011,
    );
    if (asRecipe.status !== "ok" || asParts.status !== "ok") throw new Error();
    expect(asRecipe.totalScore).toBeCloseTo(asParts.totalScore, 9);
  });

  it("sem rendimento usa a soma dos ingredientes; receita sem energia não tem grupos", () => {
    const r = deriveRecipeFood({ id: "x", name: "X", ingredients: [{ food: arroz, grams: 50 }] });
    expect(r.nutrients.energyKcal).toBeCloseTo(150, 10);
    const zero = deriveRecipeFood({ id: "z", name: "Z", ingredients: [{ food: sal, grams: 1 }] });
    expect(zero.allocations).toEqual([]);
  });

  it("rejeita receita vazia ou rendimento inválido", () => {
    expect(() => deriveRecipeFood({ id: "e", name: "E", ingredients: [] })).toThrow(DomainError);
    expect(() =>
      deriveRecipeFood({
        id: "e",
        name: "E",
        ingredients: [{ food: arroz, grams: 10 }],
        yieldGrams: 0,
      }),
    ).toThrow(DomainError);
  });
});
