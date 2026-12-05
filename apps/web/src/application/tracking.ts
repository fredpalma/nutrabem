import { computeIqdForPeriod, IQD_R_2011 } from "@nutrabem/core";
import type { DayIntake, Food, IqdParameters, PeriodIqdResult } from "@nutrabem/core";
import { entriesFor, shiftDate, toIntakeItems } from "./diary";
import type { Deps } from "./diary";
import type { AppState, Combo, ComboItemDraft, IsoDate, MealType, RecipeDef } from "./types";

/* ------------------------------------------------------------ Peso e hidratação */

/** Registra peso do dia (substitui registro existente da mesma data). */
export function recordWeight(state: AppState, date: IsoDate, weightKg: number): AppState {
  if (!(Number.isFinite(weightKg) && weightKg > 0 && weightKg < 700)) return state;
  const weights = [...state.weights.filter((w) => w.date !== date), { date, weightKg }].sort(
    (a, b) => a.date.localeCompare(b.date),
  );
  return { ...state, weights };
}

export function removeWeight(state: AppState, date: IsoDate): AppState {
  return { ...state, weights: state.weights.filter((w) => w.date !== date) };
}

/** Soma (ou subtrai, com valor negativo) água do dia, nunca abaixo de zero. */
export function addWater(state: AppState, date: IsoDate, deltaMl: number): AppState {
  const current = state.hydrationMlByDate[date] ?? 0;
  const next = Math.max(0, Math.round(current + deltaMl));
  return { ...state, hydrationMlByDate: { ...state.hydrationMlByDate, [date]: next } };
}

/* ------------------------------------------------------------ Períodos */

export interface Period {
  readonly start: IsoDate;
  readonly end: IsoDate;
}

export function lastNDays(today: IsoDate, n: number): Period {
  return { start: shiftDate(today, -(n - 1)), end: today };
}

export function datesIn(p: Period): IsoDate[] {
  const out: IsoDate[] = [];
  for (let d = p.start; d <= p.end && out.length < 366; d = shiftDate(d, 1)) out.push(d);
  return out;
}

export function iqdForPeriod(
  state: AppState,
  period: Period,
  foodsById: ReadonlyMap<string, Food>,
  params: IqdParameters = IQD_R_2011,
): PeriodIqdResult {
  const days: DayIntake[] = datesIn(period).map((date) => ({
    date,
    items: toIntakeItems(entriesFor(state, date), foodsById),
  }));
  return computeIqdForPeriod(days, params);
}

/* ------------------------------------------------------------ Combos */

export function renameCombo(state: AppState, id: string, name: string): AppState {
  const n = name.trim();
  if (!n) return state;
  return { ...state, combos: state.combos.map((c) => (c.id === id ? { ...c, name: n } : c)) };
}

export function deleteCombo(state: AppState, id: string): AppState {
  return { ...state, combos: state.combos.filter((c) => c.id !== id) };
}

export function updateComboItems(
  state: AppState,
  id: string,
  items: readonly ComboItemDraft[],
): AppState {
  return { ...state, combos: state.combos.map((c) => (c.id === id ? { ...c, items } : c)) };
}

export function setComboMeal(state: AppState, id: string, meal: MealType | undefined): AppState {
  return {
    ...state,
    combos: state.combos.map((c): Combo => {
      if (c.id !== id) return c;
      if (meal) return { ...c, defaultMeal: meal };
      const rest: { -readonly [K in keyof Combo]?: Combo[K] } = { ...c };
      delete rest.defaultMeal;
      return rest as Combo;
    }),
  };
}

/** Quantas vezes cada combo foi usado (derivado do diário, sem contador mutável). */
export function comboUsage(state: AppState): Record<string, number> {
  const counts: Record<string, number> = {};
  const seen = new Set<string>();
  for (const e of state.entries) {
    if (!e.fromComboId) continue;
    const key = `${e.fromComboId}|${e.date}|${e.meal}`;
    if (seen.has(key)) continue;
    seen.add(key);
    counts[e.fromComboId] = (counts[e.fromComboId] ?? 0) + 1;
  }
  return counts;
}

/* ------------------------------------------------------------ Receitas */

export function saveRecipe(
  state: AppState,
  recipe: Omit<RecipeDef, "id"> & { id?: string },
  deps: Deps,
): AppState {
  const ingredients = recipe.ingredients.filter((i) => i.grams > 0);
  if (!recipe.name.trim() || ingredients.length === 0) return state;
  const id = recipe.id ?? `receita-${deps.ids.next()}`;
  const def: RecipeDef = { ...recipe, id, name: recipe.name.trim(), ingredients };
  const exists = state.recipes.some((r) => r.id === id);
  return {
    ...state,
    recipes: exists ? state.recipes.map((r) => (r.id === id ? def : r)) : [...state.recipes, def],
  };
}

export function deleteRecipe(state: AppState, id: string): AppState {
  return { ...state, recipes: state.recipes.filter((r) => r.id !== id) };
}
