"use client";

import { useState } from "react";
import type { Food } from "@nutrabem/core";
import type { Combo, ComboItemDraft } from "@/application/types";
import { QuantityEditor } from "./QuantityEditor";
import { useI18n } from "@/i18n/I18nProvider";

/** Combos: pré-visualização editável antes de inserir (1 clique para confirmar). */
export function ComboPicker({
  combos,
  foodsById,
  mealLabel,
  onApply,
}: {
  combos: readonly Combo[];
  foodsById: ReadonlyMap<string, Food>;
  mealLabel: string;
  onApply: (combo: Combo, items: ComboItemDraft[]) => void;
}) {
  const { t } = useI18n();
  const m = t.comboPicker;
  const [open, setOpen] = useState<{ combo: Combo; items: ComboItemDraft[] } | null>(null);

  if (combos.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-stone-700">{m.title}</p>
      <ul className="flex flex-wrap gap-2">
        {combos.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              aria-expanded={open?.combo.id === c.id}
              onClick={() =>
                setOpen(open?.combo.id === c.id ? null : { combo: c, items: [...c.items] })
              }
              className="rounded-md bg-brand-50 px-3 py-1 text-sm text-brand-900 hover:bg-brand-100"
            >
              {c.origin === "prescricao" ? "📋 " : "⭐ "}
              {c.name}
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <div
          className="rounded-md border border-brand-100 bg-white p-3"
          role="group"
          aria-label={m.review(open.combo.name)}
        >
          <p className="mb-2 text-sm text-stone-600">{m.hint}</p>
          <ul className="space-y-2">
            {open.items.map((it, idx) => {
              const food = foodsById.get(it.foodId);
              if (!food) return null;
              return (
                <li
                  key={`${it.foodId}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <span>{food.name}</span>
                  <QuantityEditor
                    food={food}
                    value={it.quantity}
                    onChange={(q) =>
                      setOpen({
                        ...open,
                        items: open.items.map((x, i) => (i === idx ? { ...x, quantity: q } : x)),
                      })
                    }
                  />
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                onApply(open.combo, open.items);
                setOpen(null);
              }}
              className="rounded-md bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              {m.addTo(mealLabel)}
            </button>
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="px-3 py-2 text-sm text-stone-700"
            >
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
