"use client";

import { useMemo, useState } from "react";
import { deriveRecipeFood, FOOD_GROUP_LABELS } from "@nutrabem/core";
import { useAppStore } from "@/application/store";
import { deleteRecipe, saveRecipe } from "@/application/tracking";
import type { RecipeIngredientDraft } from "@/application/types";
import { TACO_FOODS } from "@/data/taco";

const BASE_BY_ID = new Map(TACO_FOODS.map((f) => [f.id, f]));
import { fmt } from "@/lib/format";
import { FoodSearch } from "./FoodSearch";
import { StatusGate } from "./StatusGate";

const field = "mt-1 block w-full rounded-md border border-stone-300 px-3 py-2";

export function RecipesScreen() {
  const { state, dispatch } = useAppStore();
  const [name, setName] = useState("");
  const [ingredients, setIngredients] = useState<RecipeIngredientDraft[]>([]);
  const [yieldG, setYieldG] = useState("");
  const [portionG, setPortionG] = useState("");

  const num = (v: string) => {
    const n = Number(v.replace(",", "."));
    return v.trim() !== "" && Number.isFinite(n) && n > 0 ? n : undefined;
  };

  const preview = useMemo(() => {
    const parts = ingredients.flatMap((i) => {
      const food = BASE_BY_ID.get(i.foodId);
      return food && i.grams > 0 ? [{ food, grams: i.grams }] : [];
    });
    if (parts.length === 0) return null;
    const y = num(yieldG);
    try {
      return deriveRecipeFood({
        id: "preview",
        name: name || "Receita",
        ingredients: parts,
        ...(y ? { yieldGrams: y } : {}),
      });
    } catch {
      return null;
    }
  }, [ingredients, yieldG, name]);

  const reset = () => {
    setName("");
    setIngredients([]);
    setYieldG("");
    setPortionG("");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Receitas</h1>
      <p className="text-stone-700">
        Monte uma preparação pelos ingredientes. O NutraBem calcula a composição por 100 g e
        distribui a energia nos grupos do IQD conforme cada ingrediente. Depois, é só buscar a
        receita no diário.
      </p>
      <StatusGate>
        <form
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const y = num(yieldG);
            const p = num(portionG);
            dispatch(
              (s, deps) =>
                saveRecipe(
                  s,
                  {
                    name,
                    ingredients,
                    ...(y ? { yieldGrams: y } : {}),
                    ...(p ? { portionGrams: p } : {}),
                  },
                  deps,
                ),
              `Receita “${name}” salva.`,
            );
            reset();
          }}
        >
          <label className="block text-sm font-medium">
            Nome da receita
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={field}
            />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">
              Ingredientes (gramas na receita inteira)
            </legend>
            {ingredients.length === 0 && (
              <p className="text-sm text-stone-500">Adicione ingredientes pela busca abaixo.</p>
            )}
            <ul className="divide-y divide-stone-100">
              {ingredients.map((i, idx) => {
                const food = BASE_BY_ID.get(i.foodId);
                return (
                  <li key={`${i.foodId}-${idx}`} className="flex items-center gap-2 py-2">
                    <span className="flex-1">{food?.name}</span>
                    <label className="sr-only" htmlFor={`ing-${idx}`}>
                      Gramas de {food?.name}
                    </label>
                    <input
                      id={`ing-${idx}`}
                      type="number"
                      min={0}
                      step="any"
                      value={i.grams}
                      onChange={(e) =>
                        setIngredients(
                          ingredients.map((x, j) =>
                            j === idx ? { ...x, grams: Math.max(0, Number(e.target.value)) } : x,
                          ),
                        )
                      }
                      className="w-24 rounded border border-stone-300 px-2 py-1 text-right"
                    />
                    <span className="text-sm">g</span>
                    <button
                      type="button"
                      aria-label={`Remover ${food?.name ?? "ingrediente"}`}
                      onClick={() => setIngredients(ingredients.filter((_, j) => j !== idx))}
                      className="px-2 text-stone-500"
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
            <FoodSearch
              foods={TACO_FOODS}
              usage={state.usage}
              mealLabel="ingredientes"
              onPick={(f) => setIngredients([...ingredients, { foodId: f.id, grams: 100 }])}
            />
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Peso final da preparação pronta (g, opcional)
              <input
                inputMode="decimal"
                value={yieldG}
                onChange={(e) => setYieldG(e.target.value)}
                className={field}
              />
              <span className="text-xs font-normal text-stone-500">
                Vazio = soma dos ingredientes (sem perda de água).
              </span>
            </label>
            <label className="text-sm font-medium">
              Tamanho da porção (g, opcional)
              <input
                inputMode="decimal"
                value={portionG}
                onChange={(e) => setPortionG(e.target.value)}
                className={field}
              />
            </label>
          </div>
          {preview && (
            <div className="rounded-md bg-brand-50 p-3 text-sm" aria-live="polite">
              <p>
                <strong>{fmt(preview.nutrients.energyKcal)} kcal</strong> por 100 g · sódio{" "}
                {fmt(preview.nutrients.sodiumMg)} mg/100 g
              </p>
              <ul className="mt-1 list-inside list-disc">
                {preview.allocations.map((a) => (
                  <li key={a.group}>
                    {FOOD_GROUP_LABELS[a.group]}: {fmt(a.energyShare * 100)}% da energia
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="submit"
            disabled={!name.trim() || ingredients.length === 0}
            className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white enabled:hover:bg-brand-700 disabled:opacity-50"
          >
            Salvar receita
          </button>
        </form>

        {state.recipes.length > 0 && (
          <section
            aria-labelledby="minhas-receitas"
            className="rounded-xl border border-stone-200 bg-white p-4"
          >
            <h2 id="minhas-receitas" className="text-lg font-semibold">
              Minhas receitas
            </h2>
            <ul className="divide-y divide-stone-100">
              {state.recipes.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <span>
                    {r.name}{" "}
                    <span className="text-xs text-stone-500">
                      ({r.ingredients.length} ingredientes)
                    </span>
                  </span>
                  <button
                    type="button"
                    className="text-sm text-stone-600 underline"
                    onClick={() =>
                      dispatch((s) => deleteRecipe(s, r.id), `Receita “${r.name}” excluída.`)
                    }
                  >
                    Excluir
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </StatusGate>
    </div>
  );
}
