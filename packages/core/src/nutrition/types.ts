/**
 * Grupos alimentares usados para alocar a energia de cada alimento.
 * A alocação é explícita e auditável: cada alimento declara qual fração da
 * sua energia vai para qual grupo e por quê (Transparência de Agrupamento).
 */
export const FOOD_GROUPS = [
  "FRUTA_INTEIRA",
  "SUCO_FRUTA_NATURAL",
  "HORTALICA_VERDE_ESCURA_ALARANJADA",
  "HORTALICA_OUTRA",
  "LEGUMINOSA",
  "CEREAL_INTEGRAL",
  "CEREAL_RAIZ_TUBERCULO",
  "LEITE_DERIVADOS",
  "CARNE_OVO",
  "OLEO_OLEAGINOSA",
] as const;

export type FoodGroup = (typeof FOOD_GROUPS)[number];

export const FOOD_GROUP_LABELS: Readonly<Record<FoodGroup, string>> = {
  FRUTA_INTEIRA: "Frutas (inteiras)",
  SUCO_FRUTA_NATURAL: "Sucos naturais de fruta",
  HORTALICA_VERDE_ESCURA_ALARANJADA: "Hortaliças verde-escuras e alaranjadas",
  HORTALICA_OUTRA: "Outras hortaliças",
  LEGUMINOSA: "Leguminosas (feijões, lentilha, grão-de-bico…)",
  CEREAL_INTEGRAL: "Cereais integrais",
  CEREAL_RAIZ_TUBERCULO: "Cereais refinados, raízes e tubérculos",
  LEITE_DERIVADOS: "Leite, derivados e bebidas de soja",
  CARNE_OVO: "Carnes e ovos",
  OLEO_OLEAGINOSA: "Óleos, oleaginosas e gordura de peixe",
};

export interface GroupAllocation {
  readonly group: FoodGroup;
  /** Fração (0–1] da energia do alimento atribuída ao grupo. */
  readonly energyShare: number;
  /** Justificativa legível para o usuário (ex.: "arroz branco é cereal refinado"). */
  readonly rationale: string;
}

export interface HouseholdMeasure {
  readonly id: string;
  readonly label: string;
  readonly grams: number;
  /** Origem do peso da medida (ex.: "POF 2008-2009"); ausente = curadoria própria. */
  readonly source?: string;
}

/** Composição por 100 g de parte comestível. */
export interface NutrientsPer100g {
  readonly energyKcal: number;
  readonly proteinG: number;
  readonly carbohydrateG: number;
  readonly totalFatG: number;
  readonly saturatedFatG: number;
  readonly fiberG: number;
  readonly sodiumMg: number;
  /**
   * Energia de gordura sólida + açúcar de adição + álcool (Gord_AA / SoFAAS), em kcal.
   * Deve ser estimada na curadoria da base (TACO/TBCA não trazem este campo direto).
   */
  readonly sofaasKcal: number;
}

export interface FoodSourceRef {
  /** Ex.: "TACO", "TBCA", "CUSTOM", "ILUSTRATIVO". */
  readonly table: string;
  readonly version: string;
  readonly code?: string;
}

export interface Food {
  readonly id: string;
  readonly name: string;
  readonly source: FoodSourceRef;
  readonly nutrients: NutrientsPer100g;
  readonly allocations: readonly GroupAllocation[];
  readonly measures: readonly HouseholdMeasure[];
  /** g/ml, necessário para registrar em ml. */
  readonly densityGPerMl?: number;
}

export type Quantity =
  | { readonly unit: "g"; readonly amount: number }
  | { readonly unit: "ml"; readonly amount: number }
  | { readonly unit: "measure"; readonly measureId: string; readonly amount: number };

export interface IntakeItem {
  readonly id: string;
  readonly food: Food;
  readonly quantity: Quantity;
}
