"use client";

import { useAppStore } from "@/application/store";
import {
  comboUsage,
  deleteCombo,
  renameCombo,
  setComboMeal,
  updateComboItems,
} from "@/application/tracking";
import { MEALS } from "@/application/types";
import type { MealType } from "@/application/types";
import { useCatalog } from "@/application/useCatalog";
import { defaultQuantity } from "@/lib/format";
import { FoodSearch } from "./FoodSearch";
import { QuantityEditor } from "./QuantityEditor";
import { StatusGate } from "./StatusGate";

export function CombosScreen() {
  const { state, dispatch } = useAppStore();
  const catalog = useCatalog();
  const usage = comboUsage(state);
  const combos = [...state.combos].sort((a, b) => (usage[b.id] ?? 0) - (usage[a.id] ?? 0));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Combos</h1>
      <p className="text-stone-700">
        Combos são refeições prontas para inserir com um clique no diário. Crie um a partir de
        qualquer refeição (“Salvar como combo”) e ajuste aqui.
      </p>
      <StatusGate>
        {combos.length === 0 && <p className="text-stone-600">Você ainda não tem combos.</p>}
        <ul className="space-y-4">
          {combos.map((c) => (
            <li key={c.id}>
              <section
                aria-label={`Combo ${c.name}`}
                className="space-y-3 rounded-xl border border-stone-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-end gap-3">
                  <label className="flex-1 text-sm font-medium">
                    Nome
                    <input
                      defaultValue={c.name}
                      onBlur={(e) => dispatch((s) => renameCombo(s, c.id, e.target.value))}
                      className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Refeição sugerida
                    <select
                      value={c.defaultMeal ?? ""}
                      onChange={(e) =>
                        dispatch((s) =>
                          setComboMeal(
                            s,
                            c.id,
                            (e.target.value || undefined) as MealType | undefined,
                          ),
                        )
                      }
                      className="mt-1 block rounded-md border border-stone-300 px-2 py-2"
                    >
                      <option value="">Qualquer refeição</option>
                      {MEALS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <span className="text-sm text-stone-600">
                    {c.origin === "prescricao" ? "Prescrição · " : ""}usado {usage[c.id] ?? 0}×
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch((s) => deleteCombo(s, c.id), `Combo “${c.name}” excluído.`)
                    }
                    className="rounded-md border border-stone-300 px-3 py-2 text-sm hover:bg-stone-100"
                  >
                    Excluir
                  </button>
                </div>
                <ul className="divide-y divide-stone-100">
                  {c.items.map((it, idx) => {
                    const food = catalog.byId.get(it.foodId);
                    if (!food) return null;
                    return (
                      <li
                        key={`${it.foodId}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 py-2"
                      >
                        <span className="flex-1">{food.name}</span>
                        <QuantityEditor
                          food={food}
                          value={it.quantity}
                          onChange={(q) =>
                            dispatch((s) =>
                              updateComboItems(
                                s,
                                c.id,
                                c.items.map((x, i) => (i === idx ? { ...x, quantity: q } : x)),
                              ),
                            )
                          }
                        />
                        <button
                          type="button"
                          aria-label={`Remover ${food.name} do combo`}
                          className="px-2 text-stone-500 hover:text-stone-800"
                          onClick={() =>
                            dispatch(
                              (s) =>
                                updateComboItems(
                                  s,
                                  c.id,
                                  c.items.filter((_, i) => i !== idx),
                                ),
                              `${food.name} removido do combo.`,
                            )
                          }
                        >
                          ✕
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <FoodSearch
                  foods={catalog.foods}
                  usage={state.usage}
                  mealLabel={`“${c.name}”`}
                  onPick={(food) =>
                    dispatch((s) =>
                      updateComboItems(s, c.id, [
                        ...c.items,
                        { foodId: food.id, quantity: defaultQuantity(food) },
                      ]),
                    )
                  }
                />
              </section>
            </li>
          ))}
        </ul>
      </StatusGate>
    </div>
  );
}
