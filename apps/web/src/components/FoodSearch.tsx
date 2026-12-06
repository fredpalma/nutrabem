"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Food } from "@nutrabem/core";
import { searchFoods } from "@/application/diary";
import type { AppState } from "@/application/types";
import { useI18n } from "@/i18n/I18nProvider";

const ANNOUNCE_DELAY_MS = 700;

/**
 * Busca tolerante a acentos; sem texto, mostra recentes/frequentes. A contagem de
 * resultados é anunciada em região viva quando a pessoa para de digitar (leitores de tela
 * descartam anúncios corteses a cada tecla) e, ao escolher, o foco volta ao campo (o
 * botão escolhido some da lista, e o foco não pode se perder).
 */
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
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(
    () => searchFoods(foods, query, usage, query.trim() === "" ? 6 : 8),
    [foods, query, usage],
  );
  const showingRecent = query.trim() === "";
  const message = showingRecent ? "" : results.length > 0 ? m.found(results.length) : m.none(query);
  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(message), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [message, query]);

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-stone-700">
        {m.label(mealLabel)}
      </label>
      <input
        id={id}
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setAnnounced("");
        }}
        placeholder={m.placeholder}
        autoComplete="off"
        className="w-full rounded-md border border-stone-300 px-3 py-2"
      />
      <p className="sr-only" role="status">
        {announced}
      </p>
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
                    inputRef.current?.focus();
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
        !showingRecent && (
          // Visível para quem enxerga; o leitor de tela já ouviu pela região viva acima.
          <p className="text-sm text-stone-600" aria-hidden="true">
            {m.none(query)}
          </p>
        )
      )}
    </div>
  );
}
