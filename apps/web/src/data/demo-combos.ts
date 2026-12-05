import type { Combo } from "@/application/types";

export const DEMO_COMBOS: readonly Combo[] = [
  {
    id: "combo-cafe-habitual",
    name: "Café da manhã habitual",
    defaultMeal: "CAFE_DA_MANHA",
    origin: "usuario",
    items: [
      { foodId: "pao-frances", quantity: { unit: "measure", measureId: "unidade", amount: 1 } },
      { foodId: "queijo-minas", quantity: { unit: "measure", measureId: "fatia", amount: 1 } },
      { foodId: "cafe", quantity: { unit: "ml", amount: 100 } },
      { foodId: "banana", quantity: { unit: "measure", measureId: "unidade", amount: 1 } },
    ],
  },
  {
    id: "combo-prato-feito",
    name: "Prato feito (prescrição de exemplo)",
    defaultMeal: "ALMOCO",
    origin: "prescricao",
    items: [
      {
        foodId: "arroz-integral",
        quantity: { unit: "measure", measureId: "colher-servir", amount: 3 },
      },
      { foodId: "feijao-carioca", quantity: { unit: "measure", measureId: "concha", amount: 1 } },
      { foodId: "frango-grelhado", quantity: { unit: "g", amount: 100 } },
      { foodId: "alface", quantity: { unit: "g", amount: 30 } },
      { foodId: "cenoura", quantity: { unit: "g", amount: 36 } },
      { foodId: "azeite", quantity: { unit: "measure", measureId: "colher-sopa", amount: 0.5 } },
    ],
  },
];
