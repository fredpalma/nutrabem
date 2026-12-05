import type { Food, Quantity } from "@nutrabem/core";

export function fmt(n: number, decimals = 0): string {
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function describeQuantity(food: Food, q: Quantity): string {
  switch (q.unit) {
    case "g":
      return `${fmt(q.amount)} g`;
    case "ml":
      return `${fmt(q.amount)} ml`;
    case "measure": {
      const m = food.measures.find((x) => x.id === q.measureId);
      return `${fmt(q.amount, q.amount % 1 === 0 ? 0 : 1)} × ${m?.label ?? "medida"}`;
    }
  }
}

/** Quantidade sugerida ao adicionar: 1 medida caseira, senão 100 g. */
export function defaultQuantity(food: Food): Quantity {
  const first = food.measures[0];
  return first ? { unit: "measure", measureId: first.id, amount: 1 } : { unit: "g", amount: 100 };
}
