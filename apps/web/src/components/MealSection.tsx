"use client";

import { nutrientsForGrams, resolveGrams } from "@nutrabem/core";
import type { Food } from "@nutrabem/core";
import {
  addEntry,
  applyCombo,
  duplicate,
  removeEntry,
  saveMealAsCombo,
  shiftDate,
  updateEntryQuantity,
} from "@/application/diary";
import { useAppStore } from "@/application/store";
import type { DiaryEntry, IsoDate, MealType } from "@/application/types";
import { defaultQuantity, fmt } from "@/lib/format";
import { ComboPicker } from "./ComboPicker";
import { FoodSearch } from "./FoodSearch";
import { QuantityEditor } from "./QuantityEditor";

function entryKcal(food: Food, e: DiaryEntry): number {
  try {
    return nutrientsForGrams(food.nutrients, resolveGrams(food, e.quantity)).energyKcal;
  } catch {
    return 0;
  }
}

export function MealSection({
  date,
  meal,
  label,
  entries,
  foods,
  foodsById,
}: {
  date: IsoDate;
  meal: MealType;
  label: string;
  entries: readonly DiaryEntry[];
  foods: readonly Food[];
  foodsById: ReadonlyMap<string, Food>;
}) {
  const { state, dispatch } = useAppStore();
  const headingId = `refeicao-${meal}`;
  const total = entries.reduce((s, e) => {
    const f = foodsById.get(e.foodId);
    return s + (f ? entryKcal(f, e) : 0);
  }, 0);
  const yesterday = shiftDate(date, -1);
  const hasYesterday = state.entries.some((e) => e.date === yesterday && e.meal === meal);
  const combos = state.combos.filter((c) => !c.defaultMeal || c.defaultMeal === meal);

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={headingId} className="text-lg font-semibold">
          {label}
        </h2>
        <span className="text-sm text-stone-600">{fmt(total)} kcal</span>
      </div>

      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-stone-500">
          Nada registrado ainda. Que tal começar por aqui?
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-100">
          {entries.map((e) => {
            const food = foodsById.get(e.foodId);
            if (!food) return null;
            return (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 basis-full sm:basis-0 sm:flex-1">
                  {food.name}
                  <span className="ml-2 text-xs text-stone-500">
                    {fmt(entryKcal(food, e))} kcal
                  </span>
                </span>
                <QuantityEditor
                  food={food}
                  value={e.quantity}
                  onChange={(q) => dispatch((s) => updateEntryQuantity(s, e.id, q))}
                />
                <button
                  type="button"
                  onClick={() => dispatch((s) => removeEntry(s, e.id), `${food.name} removido.`)}
                  aria-label={`Remover ${food.name}`}
                  className="rounded px-2 py-1 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                >
                  ✕
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 space-y-4 border-t border-stone-100 pt-4">
        <FoodSearch
          foods={foods}
          usage={state.usage}
          mealLabel={label}
          onPick={(food) =>
            dispatch(
              (s, deps) =>
                addEntry(s, { date, meal, foodId: food.id, quantity: defaultQuantity(food) }, deps),
              `${food.name} adicionado.`,
            )
          }
        />
        <ComboPicker
          combos={combos}
          foodsById={foodsById}
          mealLabel={label}
          onApply={(combo, items) =>
            dispatch(
              (s, deps) => applyCombo(s, combo, { date, meal }, items, deps),
              `Combo “${combo.name}” adicionado.`,
            )
          }
        />
        <div className="flex flex-wrap gap-3 text-sm">
          {hasYesterday && (
            <button
              type="button"
              className="text-brand-700 underline"
              onClick={() =>
                dispatch((s, deps) => {
                  const copied = duplicate(s, { date: yesterday, meal }, date, deps);
                  return copied;
                }, `${label} de ontem copiado.`)
              }
            >
              Repetir {label.toLowerCase()} de ontem
            </button>
          )}
          {entries.length > 0 && (
            <button
              type="button"
              className="text-brand-700 underline"
              onClick={() =>
                dispatch(
                  (s, deps) =>
                    saveMealAsCombo(
                      s,
                      { date, meal },
                      `${label} de ${date.split("-").reverse().join("/")}`,
                      deps,
                    ),
                  "Refeição salva como combo.",
                )
              }
            >
              Salvar como combo
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
