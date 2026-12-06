import type { Food, Quantity } from "@nutrabem/core";

/** Quantidade sugerida ao adicionar: 1 medida caseira, senão 100 g. */
export function defaultQuantity(food: Food): Quantity {
  const first = food.measures[0];
  return first ? { unit: "measure", measureId: first.id, amount: 1 } : { unit: "g", amount: 100 };
}
