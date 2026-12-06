"use client";

import { useId } from "react";
import type { Food, Quantity } from "@nutrabem/core";
import { useI18n } from "@/i18n/I18nProvider";

/** Edição inline de quantidade: número + unidade (g, ml quando houver densidade, medidas caseiras). */
export function QuantityEditor({
  food,
  value,
  onChange,
}: {
  food: Food;
  value: Quantity;
  onChange: (q: Quantity) => void;
}) {
  const id = useId();
  const { t } = useI18n();
  const unitKey = value.unit === "measure" ? `m:${value.measureId}` : value.unit;

  const setAmount = (raw: string) => {
    const amount = Number(raw.replace(",", "."));
    if (!Number.isFinite(amount) || amount < 0) return;
    onChange({ ...value, amount });
  };

  const setUnit = (key: string) => {
    if (key === "g" || key === "ml") onChange({ unit: key, amount: value.amount });
    else onChange({ unit: "measure", measureId: key.slice(2), amount: value.amount });
  };

  return (
    <div className="flex items-center gap-1">
      <label htmlFor={`${id}-q`} className="sr-only">
        {t.quantity.amountOf(food.name)}
      </label>
      <input
        id={`${id}-q`}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        value={value.amount}
        onChange={(e) => setAmount(e.target.value)}
        className="w-20 rounded border border-stone-300 px-2 py-1 text-right"
      />
      <label htmlFor={`${id}-u`} className="sr-only">
        {t.quantity.unitOf(food.name)}
      </label>
      <select
        id={`${id}-u`}
        value={unitKey}
        onChange={(e) => setUnit(e.target.value)}
        className="max-w-44 rounded border border-stone-300 px-1 py-1 text-sm"
      >
        <option value="g">g</option>
        {food.densityGPerMl !== undefined && <option value="ml">ml</option>}
        {food.measures.map((m) => (
          <option key={m.id} value={`m:${m.id}`}>
            {m.label} ({m.grams} g){m.source ? ` · ${m.source}` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
