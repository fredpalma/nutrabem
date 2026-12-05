import type { Combo } from "@/application/types";

/** Combos de exemplo com alimentos da TACO 4ª ed. (quantidades em gramas). */
export const DEMO_COMBOS: readonly Combo[] = [
  {
    id: "combo-cafe-habitual",
    name: "Café da manhã habitual",
    defaultMeal: "CAFE_DA_MANHA",
    origin: "usuario",
    items: [
      { foodId: "TACO:53", quantity: { unit: "g", amount: 50 } }, // Pão, trigo, francês
      { foodId: "TACO:461", quantity: { unit: "g", amount: 30 } }, // Queijo, minas, frescal
      { foodId: "TACO:471", quantity: { unit: "g", amount: 100 } }, // Café, infusão 10%
      { foodId: "TACO:182", quantity: { unit: "g", amount: 55 } }, // Banana, prata, crua
    ],
  },
  {
    id: "combo-prato-feito",
    name: "Prato feito (prescrição de exemplo)",
    defaultMeal: "ALMOCO",
    origin: "prescricao",
    items: [
      { foodId: "TACO:1", quantity: { unit: "g", amount: 135 } }, // Arroz, integral, cozido
      { foodId: "TACO:561", quantity: { unit: "g", amount: 86 } }, // Feijão, carioca, cozido
      { foodId: "TACO:410", quantity: { unit: "g", amount: 100 } }, // Frango, peito, sem pele, grelhado
      { foodId: "TACO:78", quantity: { unit: "g", amount: 30 } }, // Alface, crespa, crua
      { foodId: "TACO:110", quantity: { unit: "g", amount: 36 } }, // Cenoura, crua
      { foodId: "TACO:260", quantity: { unit: "g", amount: 4 } }, // Azeite, de oliva, extra virgem
    ],
  },
];
