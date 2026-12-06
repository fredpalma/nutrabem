"use client";

import { useId, useMemo, useState } from "react";
import type { Food } from "@nutrabem/core";
import { searchFoods } from "@/application/diary";
import type { AppState } from "@/application/types";
import { useI18n } from "@/i18n/I18nProvider";

/** Busca tolerante a acentos; sem texto, mostra recentes/frequentes. */
export function FoodSearch({
  foods,
  usage,
  onPick,
  mealLabel,
}: {
  foods: readonly Food[];
  usage: AppState["usage"];
  onPick: (food: Food) => void;
  mealLabel: string;
}) {
  const id = useId();
  const { t } = useI18n();
  const m = t.foodSearch;
  const [query, setQuery] = useState("");
  const results = useMemo(
    () => searchFoods(foods, query, usage, query.trim() === "" ? 6 : 8),
    [foods, query, usage],
  );
  const showingRecent = query.trim() === "";

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-stone-700">
        {m.label(mealLabel)}
      </label>
      <input
        id={id}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={m.placeholder}
        autoComplete="off"
        className="w-full rounded-md border border-stone-300 px-3 py-2"
      />
      {results.length > 0 ? (
        <div>
          {showingRecent && <p className="text-xs text-stone-500">{m.recent}</p>}
          <ul className="mt-1 flex flex-wrap gap-2" aria-label={m.results}>
            {results.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPick(f);
                    setQuery("");
                  }}
                  className="rounded-full border border-brand-600 px-3 py-1 text-sm text-brand-700 hover:bg-brand-50"
                >
                  + {f.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        !showingRecent && <p className="text-sm text-stone-600">{m.none(query)}</p>
      )}
    </div>
  );
}
