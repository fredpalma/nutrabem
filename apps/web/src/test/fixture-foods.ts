import type { Food, FoodGroup, HouseholdMeasure, NutrientsPer100g } from "@nutrabem/core";

/**
 * Alimentos de TESTE (valores aproximados) para os testes unitários dos casos de uso.
 * Valores aproximados apenas para demonstrar o fluxo. A fase 2 importa a TACO/TBCA
 * com versão, citação e curadoria da alocação de grupos (FoodGroupAllocation).
 */
const SOURCE = { table: "ILUSTRATIVO", version: "fase-1" } as const;

type N = Pick<NutrientsPer100g, "energyKcal"> & Partial<NutrientsPer100g>;

function food(
  id: string,
  name: string,
  n: N,
  allocations: readonly [FoodGroup, number, string][],
  measures: readonly HouseholdMeasure[] = [],
  densityGPerMl?: number,
): Food {
  return {
    id,
    name,
    source: SOURCE,
    nutrients: {
      proteinG: 0,
      carbohydrateG: 0,
      totalFatG: 0,
      saturatedFatG: 0,
      fiberG: 0,
      sodiumMg: 0,
      sofaasKcal: 0,
      ...n,
    },
    allocations: allocations.map(([group, energyShare, rationale]) => ({
      group,
      energyShare,
      rationale,
    })),
    measures,
    ...(densityGPerMl !== undefined ? { densityGPerMl } : {}),
  };
}

const m = (id: string, label: string, grams: number): HouseholdMeasure => ({ id, label, grams });

export const DEMO_FOODS: readonly Food[] = [
  food(
    "arroz-branco",
    "Arroz branco cozido",
    {
      energyKcal: 128,
      proteinG: 2.5,
      carbohydrateG: 28,
      totalFatG: 0.2,
      saturatedFatG: 0.1,
      fiberG: 1.6,
      sodiumMg: 1,
    },
    [["CEREAL_RAIZ_TUBERCULO", 1, "Arroz polido é cereal refinado."]],
    [m("colher-servir", "colher de servir", 45)],
  ),
  food(
    "arroz-integral",
    "Arroz integral cozido",
    {
      energyKcal: 124,
      proteinG: 2.6,
      carbohydrateG: 26,
      totalFatG: 1,
      saturatedFatG: 0.3,
      fiberG: 2.7,
      sodiumMg: 1,
    },
    [["CEREAL_INTEGRAL", 1, "Grão inteiro preserva farelo e gérmen: cereal integral."]],
    [m("colher-servir", "colher de servir", 45)],
  ),
  food(
    "feijao-carioca",
    "Feijão carioca cozido",
    {
      energyKcal: 76,
      proteinG: 4.8,
      carbohydrateG: 13.6,
      totalFatG: 0.5,
      saturatedFatG: 0.1,
      fiberG: 8.5,
      sodiumMg: 2,
    },
    [
      [
        "LEGUMINOSA",
        1,
        "Feijões são leguminosas: completam o grupo de carnes e o excedente conta como vegetal (regra do IQD-R).",
      ],
    ],
    [m("concha", "concha média", 86)],
  ),
  food(
    "pao-frances",
    "Pão francês",
    {
      energyKcal: 300,
      proteinG: 8,
      carbohydrateG: 58.6,
      totalFatG: 3.1,
      saturatedFatG: 0.9,
      fiberG: 2.3,
      sodiumMg: 648,
    },
    [["CEREAL_RAIZ_TUBERCULO", 1, "Pão de farinha de trigo refinada: cereal refinado."]],
    [m("unidade", "unidade", 50)],
  ),
  food(
    "leite-integral",
    "Leite de vaca integral",
    {
      energyKcal: 61,
      proteinG: 3.2,
      carbohydrateG: 4.7,
      totalFatG: 3.3,
      saturatedFatG: 2,
      sodiumMg: 50,
      sofaasKcal: 0,
    },
    [["LEITE_DERIVADOS", 1, "Leite fluido: grupo do leite e derivados."]],
    [m("copo", "copo americano (190 ml)", 196)],
    1.03,
  ),
  food(
    "queijo-minas",
    "Queijo minas frescal",
    {
      energyKcal: 264,
      proteinG: 17.4,
      carbohydrateG: 3.2,
      totalFatG: 20.2,
      saturatedFatG: 11,
      sodiumMg: 31,
    },
    [["LEITE_DERIVADOS", 1, "Queijo é derivado do leite."]],
    [m("fatia", "fatia média", 30)],
  ),
  food(
    "banana",
    "Banana prata",
    { energyKcal: 98, proteinG: 1.3, carbohydrateG: 26, totalFatG: 0.1, fiberG: 2 },
    [["FRUTA_INTEIRA", 1, "Fruta in natura: conta em frutas totais e frutas integrais."]],
    [m("unidade", "unidade média", 55)],
  ),
  food(
    "suco-laranja",
    "Suco de laranja natural",
    { energyKcal: 33, proteinG: 0.7, carbohydrateG: 7.6, sodiumMg: 1 },
    [
      [
        "SUCO_FRUTA_NATURAL",
        1,
        "Suco natural conta em frutas totais, mas não em frutas integrais.",
      ],
    ],
    [m("copo", "copo (200 ml)", 208)],
    1.04,
  ),
  food(
    "alface",
    "Alface crespa",
    { energyKcal: 11, proteinG: 1.3, carbohydrateG: 1.7, fiberG: 1.8, sodiumMg: 3 },
    [["HORTALICA_OUTRA", 1, "Folha de cor clara: outras hortaliças."]],
    [m("folhas", "3 folhas médias", 30)],
  ),
  food(
    "cenoura",
    "Cenoura crua",
    { energyKcal: 34, proteinG: 1.3, carbohydrateG: 7.7, fiberG: 3.2, sodiumMg: 3 },
    [
      [
        "HORTALICA_VERDE_ESCURA_ALARANJADA",
        1,
        "Hortaliça alaranjada: conta em vegetais verde-escuros/alaranjados.",
      ],
    ],
    [m("colher-sopa", "colher de sopa ralada", 12)],
  ),
  food(
    "couve-refogada",
    "Couve refogada com óleo",
    {
      energyKcal: 90,
      proteinG: 1.7,
      carbohydrateG: 8.7,
      totalFatG: 6.6,
      saturatedFatG: 0.9,
      fiberG: 5.7,
      sodiumMg: 6,
    },
    [
      ["HORTALICA_VERDE_ESCURA_ALARANJADA", 0.35, "Couve é hortaliça verde-escura."],
      ["OLEO_OLEAGINOSA", 0.65, "O óleo do refogado é gordura insaturada (grupo de óleos)."],
    ],
    [m("colher-servir", "colher de servir", 42)],
  ),
  food(
    "frango-grelhado",
    "Peito de frango grelhado",
    { energyKcal: 159, proteinG: 32, totalFatG: 2.5, saturatedFatG: 0.8, sodiumMg: 50 },
    [["CARNE_OVO", 1, "Carne de ave: grupo de carnes e ovos."]],
    [m("file", "filé médio", 100)],
  ),
  food(
    "ovo-cozido",
    "Ovo de galinha cozido",
    {
      energyKcal: 146,
      proteinG: 13.3,
      carbohydrateG: 0.6,
      totalFatG: 9.5,
      saturatedFatG: 2.9,
      sodiumMg: 146,
    },
    [["CARNE_OVO", 1, "Ovo: grupo de carnes e ovos."]],
    [m("unidade", "unidade", 50)],
  ),
  food(
    "azeite",
    "Azeite de oliva",
    { energyKcal: 884, totalFatG: 100, saturatedFatG: 14.9 },
    [["OLEO_OLEAGINOSA", 1, "Óleo vegetal rico em gordura monoinsaturada."]],
    [m("colher-sopa", "colher de sopa", 8)],
    0.92,
  ),
  food(
    "manteiga",
    "Manteiga com sal",
    { energyKcal: 726, totalFatG: 82.4, saturatedFatG: 48, sodiumMg: 579, sofaasKcal: 726 },
    [],
    [m("ponta-faca", "ponta de faca", 5)],
  ),
  food(
    "acucar",
    "Açúcar refinado",
    { energyKcal: 387, carbohydrateG: 99.5, sofaasKcal: 387 },
    [],
    [m("colher-cha", "colher de chá", 5)],
  ),
  food(
    "cafe",
    "Café coado sem açúcar",
    { energyKcal: 9, proteinG: 0.7, carbohydrateG: 1.5, sodiumMg: 1 },
    [],
    [m("xicara", "xícara (50 ml)", 50)],
    1,
  ),
  food(
    "refrigerante",
    "Refrigerante de cola",
    { energyKcal: 39, carbohydrateG: 10, sodiumMg: 4, sofaasKcal: 39 },
    [],
    [m("lata", "lata (350 ml)", 364)],
    1.04,
  ),
];

export const DEMO_FOODS_BY_ID: ReadonlyMap<string, Food> = new Map(
  DEMO_FOODS.map((f) => [f.id, f]),
);
