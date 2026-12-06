"use client";

import { useI18n } from "@/i18n/I18nProvider";

export const PERIOD_PRESETS = [7, 30, 90] as const;
export type PeriodPreset = (typeof PERIOD_PRESETS)[number];

/** Filtro de período em uma linha, acima do conteúdo que ele recorta. */
export function PeriodFilter({
  value,
  onChange,
}: {
  value: PeriodPreset;
  onChange: (v: PeriodPreset) => void;
}) {
  const { t } = useI18n();
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">{t.period.legend}</legend>
      {PERIOD_PRESETS.map((n) => (
        <label
          key={n}
          className={`cursor-pointer rounded-full border px-3 py-1 text-sm has-[:focus-visible]:outline-2 ${value === n ? "border-brand-600 bg-brand-50 font-semibold text-brand-700" : "border-stone-300 bg-white"}`}
        >
          <input
            type="radio"
            name="periodo"
            value={n}
            checked={value === n}
            onChange={() => onChange(n)}
            className="sr-only"
          />
          {value === n ? "✓ " : ""}
          {t.period.lastDays(n)}
        </label>
      ))}
    </fieldset>
  );
}
