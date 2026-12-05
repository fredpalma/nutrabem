import type { ActivityLevel, EquationSex, Quantity } from "@nutrabem/core";

export const MEALS = [
  { id: "CAFE_DA_MANHA", label: "Café da manhã" },
  { id: "ALMOCO", label: "Almoço" },
  { id: "LANCHE", label: "Lanche" },
  { id: "JANTAR", label: "Jantar" },
  { id: "CEIA", label: "Ceia" },
] as const;

export type MealType = (typeof MEALS)[number]["id"];

/** Data local no formato AAAA-MM-DD. */
export type IsoDate = string;

export interface DiaryEntry {
  readonly id: string;
  readonly date: IsoDate;
  readonly meal: MealType;
  readonly foodId: string;
  readonly quantity: Quantity;
  readonly createdAt: string;
  readonly fromComboId?: string;
}

export interface ComboItemDraft {
  readonly foodId: string;
  readonly quantity: Quantity;
}

export interface Combo {
  readonly id: string;
  readonly name: string;
  readonly defaultMeal?: MealType;
  readonly origin: "usuario" | "prescricao";
  readonly items: readonly ComboItemDraft[];
}

export interface ProfileData {
  readonly weightKg?: number;
  readonly heightCm?: number;
  readonly ageYears?: number;
  readonly sex?: EquationSex;
  readonly activity?: ActivityLevel;
  /** Meta energética definida manualmente ou por prescrição (sobrepõe a sugestão). */
  readonly manualEnergyKcal?: number;
}

export interface WeightRecord {
  readonly date: IsoDate;
  readonly weightKg: number;
}

export interface RecipeIngredientDraft {
  readonly foodId: string;
  readonly grams: number;
}

export interface RecipeDef {
  readonly id: string;
  readonly name: string;
  readonly ingredients: readonly RecipeIngredientDraft[];
  /** Peso final da preparação (g); vazio = soma dos ingredientes. */
  readonly yieldGrams?: number;
  /** Porção caseira sugerida (g). */
  readonly portionGrams?: number;
}

export interface FoodUsage {
  readonly count: number;
  readonly lastUsedAt: string;
}

export interface AppState {
  readonly schemaVersion: 1;
  readonly entries: readonly DiaryEntry[];
  readonly combos: readonly Combo[];
  readonly profile: ProfileData;
  readonly usage: Readonly<Record<string, FoodUsage>>;
  readonly weights: readonly WeightRecord[];
  readonly hydrationMlByDate: Readonly<Record<IsoDate, number>>;
  readonly recipes: readonly RecipeDef[];
}
