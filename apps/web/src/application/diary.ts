import { computeIqd, IQD_R_2011 } from "@nutrabem/core";
import type { Food, IntakeItem, IqdParameters, IqdResult, Quantity } from "@nutrabem/core";
import type { AppState, Combo, ComboItemDraft, DiaryEntry, IsoDate, MealType } from "./types";

/**
 * Casos de uso do diário: funções puras (estado → novo estado).
 * Sem efeitos colaterais; persistência fica no adaptador de infraestrutura.
 */

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}

export interface Deps {
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

export const EMPTY_STATE: AppState = {
  schemaVersion: 1,
  entries: [],
  combos: [],
  profile: {},
  usage: {},
  weights: [],
  hydrationMlByDate: {},
  recipes: [],
};

function touchUsage(state: AppState, foodIds: readonly string[], at: string): AppState["usage"] {
  const usage = { ...state.usage };
  for (const id of foodIds) {
    usage[id] = { count: (usage[id]?.count ?? 0) + 1, lastUsedAt: at };
  }
  return usage;
}

export function addEntry(
  state: AppState,
  input: {
    date: IsoDate;
    meal: MealType;
    foodId: string;
    quantity: Quantity;
    fromComboId?: string;
  },
  deps: Deps,
): AppState {
  const at = deps.clock.now().toISOString();
  const entry: DiaryEntry = { id: deps.ids.next(), createdAt: at, ...input };
  return {
    ...state,
    entries: [...state.entries, entry],
    usage: touchUsage(state, [input.foodId], at),
  };
}

export function updateEntryQuantity(
  state: AppState,
  entryId: string,
  quantity: Quantity,
): AppState {
  return {
    ...state,
    entries: state.entries.map((e) => (e.id === entryId ? { ...e, quantity } : e)),
  };
}

export function removeEntry(state: AppState, entryId: string): AppState {
  return { ...state, entries: state.entries.filter((e) => e.id !== entryId) };
}

/** Insere os itens (possivelmente editados pelo usuário) de um combo numa refeição. */
export function applyCombo(
  state: AppState,
  combo: Combo,
  target: { date: IsoDate; meal: MealType },
  items: readonly ComboItemDraft[],
  deps: Deps,
): AppState {
  return items.reduce(
    (s, it) =>
      addEntry(
        s,
        { ...target, foodId: it.foodId, quantity: it.quantity, fromComboId: combo.id },
        deps,
      ),
    state,
  );
}

export function saveMealAsCombo(
  state: AppState,
  source: { date: IsoDate; meal: MealType },
  name: string,
  deps: Deps,
): AppState {
  const items = entriesFor(state, source.date, source.meal).map((e) => ({
    foodId: e.foodId,
    quantity: e.quantity,
  }));
  if (items.length === 0) return state;
  const combo: Combo = {
    id: deps.ids.next(),
    name: name.trim() || "Meu combo",
    defaultMeal: source.meal,
    origin: "usuario",
    items,
  };
  return { ...state, combos: [...state.combos, combo] };
}

/** Copia os itens de uma refeição (ou do dia todo, se meal for omitido) para outra data. */
export function duplicate(
  state: AppState,
  from: { date: IsoDate; meal?: MealType },
  toDate: IsoDate,
  deps: Deps,
): AppState {
  const source = state.entries.filter(
    (e) => e.date === from.date && (from.meal === undefined || e.meal === from.meal),
  );
  return source.reduce(
    (s, e) =>
      addEntry(s, { date: toDate, meal: e.meal, foodId: e.foodId, quantity: e.quantity }, deps),
    state,
  );
}

export function entriesFor(state: AppState, date: IsoDate, meal?: MealType): DiaryEntry[] {
  return state.entries.filter((e) => e.date === date && (meal === undefined || e.meal === meal));
}

export function toIntakeItems(
  entries: readonly DiaryEntry[],
  foodsById: ReadonlyMap<string, Food>,
): IntakeItem[] {
  return entries.flatMap((e) => {
    const food = foodsById.get(e.foodId);
    return food ? [{ id: e.id, food, quantity: e.quantity }] : [];
  });
}

export function iqdForDate(
  state: AppState,
  date: IsoDate,
  foodsById: ReadonlyMap<string, Food>,
  params: IqdParameters = IQD_R_2011,
): IqdResult {
  return computeIqd(toIntakeItems(entriesFor(state, date), foodsById), params);
}

/** Remove acentos e caixa para busca tolerante ("pao" encontra "Pão"). */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

/**
 * Busca com ranqueamento determinístico: correspondência no início do nome,
 * depois frequência de uso e uso recente. Consulta vazia → recentes/frequentes.
 */
export function searchFoods(
  foods: readonly Food[],
  query: string,
  usage: AppState["usage"],
  limit = 8,
): Food[] {
  const q = normalize(query);
  const terms = q.split(/\s+/).filter(Boolean);
  const scored = foods
    .map((f) => {
      const name = normalize(f.name);
      const matches = terms.every((t) => name.includes(t));
      const u = usage[f.id];
      return {
        f,
        matches: terms.length === 0 ? u !== undefined : matches,
        prefix: terms.length > 0 && name.startsWith(terms[0] ?? "") ? 1 : 0,
        count: u?.count ?? 0,
        last: u?.lastUsedAt ?? "",
      };
    })
    .filter((x) => x.matches);
  scored.sort(
    (a, b) =>
      b.prefix - a.prefix ||
      b.count - a.count ||
      b.last.localeCompare(a.last) ||
      a.f.name.localeCompare(b.f.name, "pt-BR"),
  );
  return scored.slice(0, limit).map((x) => x.f);
}

export function shiftDate(date: IsoDate, days: number): IsoDate {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function todayLocal(now: Date): IsoDate {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
