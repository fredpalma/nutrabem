"use client";

import { addWater } from "@/application/tracking";
import { useAppStore } from "@/application/store";
import type { IsoDate } from "@/application/types";
import { useI18n } from "@/i18n/I18nProvider";

/** Registro de água em 1 toque (copo de 250 ml), com correção. */
export function HydrationCard({ date }: { date: IsoDate }) {
  const { state, dispatch } = useAppStore();
  const { t, fmt } = useI18n();
  const ml = state.hydrationMlByDate[date] ?? 0;
  const btn = "rounded-md border border-sky-300 px-3 py-1 text-sm text-sky-900 hover:bg-sky-50";
  return (
    <section
      aria-labelledby="agua"
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <h2 id="agua" className="text-sm text-stone-600">
        {t.hydration.title}
      </h2>
      <p className="text-2xl font-bold text-sky-900" aria-live="polite">
        {fmt(ml)} ml
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          className={btn}
          onClick={() => dispatch((s) => addWater(s, date, 250))}
        >
          {t.hydration.add}
        </button>
        <button
          type="button"
          className={btn}
          disabled={ml === 0}
          onClick={() => dispatch((s) => addWater(s, date, -250))}
          aria-label={t.hydration.removeLabel}
        >
          − 250 ml
        </button>
      </div>
    </section>
  );
}
