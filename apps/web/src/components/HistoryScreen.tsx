"use client";

import { useMemo, useState } from "react";
import { roundTo } from "@nutrabem/core";
import { todayLocal } from "@/application/diary";
import { bmiFor } from "@/application/profile";
import { useAppStore } from "@/application/store";
import {
  datesIn,
  iqdForPeriod,
  lastNDays,
  recordWeight,
  removeWeight,
} from "@/application/tracking";
import { useCatalog } from "@/application/useCatalog";
import { PeriodFilter } from "./PeriodFilter";
import type { PeriodPreset } from "./PeriodFilter";
import { StatusGate } from "./StatusGate";
import { TrendChart } from "./TrendChart";
import { useI18n } from "@/i18n/I18nProvider";

export function HistoryScreen() {
  const { state, dispatch } = useAppStore();
  const { t, fmt, fmtDate } = useI18n();
  const m = t.history;
  const catalog = useCatalog();
  const [preset, setPreset] = useState<PeriodPreset>(30);
  const today = todayLocal(new Date());
  const period = useMemo(() => lastNDays(today, preset), [today, preset]);
  const dates = useMemo(() => datesIn(period), [period]);
  const iqd = useMemo(() => iqdForPeriod(state, period, catalog.byId), [state, period, catalog]);

  const [wDate, setWDate] = useState(today);
  const [wKg, setWKg] = useState("");

  const waterDays = dates.flatMap((d) => {
    const v = state.hydrationMlByDate[d];
    return v ? [v] : [];
  });
  const waterAvg = waterDays.length
    ? waterDays.reduce((a, b) => a + b, 0) / waterDays.length
    : null;
  const weightByDate = new Map(state.weights.map((w) => [w.date, w.weightKg]));
  const latest = state.weights.at(-1);
  const bmi = latest ? bmiFor({ ...state.profile, weightKg: latest.weightKg }) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{m.title}</h1>
        <PeriodFilter value={preset} onChange={setPreset} />
      </div>
      <StatusGate>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-600">{m.periodIqd}</p>
            <p className="text-3xl font-bold text-brand-700">
              {iqd.pooled.status === "ok" ? fmt(roundTo(iqd.pooled.totalScore, 1), 1) : "—"}
            </p>
            <p className="text-xs text-stone-500">
              {m.daysWith(iqd.daysWithIntake, iqd.daysInPeriod)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-600">{m.latestWeight}</p>
            <p className="text-3xl font-bold">{latest ? `${fmt(latest.weightKg, 1)} kg` : "—"}</p>
            <p className="text-xs text-stone-500">
              {bmi ? m.bmi(fmt(roundTo(bmi.bmi, 1), 1)) : m.bmiMissing}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-600">{m.waterAvg}</p>
            <p className="text-3xl font-bold text-sky-900">
              {waterAvg === null ? "—" : `${fmt(waterAvg)} ml`}
            </p>
          </div>
        </div>

        <TrendChart
          title={m.chartIqd}
          unit={m.points}
          yMin={0}
          yMax={100}
          points={iqd.daily.map((d) => ({
            date: d.date,
            value: d.result.status === "ok" ? d.result.totalScore : null,
          }))}
        />
        <TrendChart
          title={m.chartWeight}
          unit="kg"
          points={dates.map((d) => ({ date: d, value: weightByDate.get(d) ?? null }))}
        />
        <TrendChart
          title={m.chartWater}
          unit="ml"
          decimals={0}
          yMin={0}
          points={dates.map((d) => ({ date: d, value: state.hydrationMlByDate[d] ?? null }))}
        />

        <section aria-labelledby="peso" className="rounded-xl border border-stone-200 bg-white p-4">
          <h2 id="peso" className="text-lg font-semibold">
            {m.recordWeight}
          </h2>
          <form
            className="mt-2 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const kg = Number(wKg.replace(",", "."));
              dispatch((s) => recordWeight(s, wDate, kg), m.weightSaved);
              setWKg("");
            }}
          >
            <label className="text-sm">
              {m.date}
              <input
                type="date"
                value={wDate}
                max={today}
                onChange={(e) => setWDate(e.target.value)}
                className="mt-1 block rounded-md border border-stone-300 px-2 py-2"
              />
            </label>
            <label className="text-sm">
              {m.weightKg}
              <input
                inputMode="decimal"
                required
                value={wKg}
                onChange={(e) => setWKg(e.target.value)}
                className="mt-1 block w-28 rounded-md border border-stone-300 px-2 py-2"
              />
            </label>
            <button
              type="submit"
              className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700"
            >
              {t.common.save}
            </button>
          </form>
          {state.weights.length > 0 && (
            <ul className="mt-4 divide-y divide-stone-100 text-sm">
              {[...state.weights]
                .reverse()
                .slice(0, 10)
                .map((w) => (
                  <li key={w.date} className="flex items-center justify-between py-2">
                    <span>
                      {fmtDate(w.date)} · {fmt(w.weightKg, 1)} kg
                    </span>
                    <button
                      type="button"
                      className="text-stone-500 hover:text-stone-800"
                      aria-label={m.removeWeight(fmtDate(w.date))}
                      onClick={() => dispatch((s) => removeWeight(s, w.date), m.weightRemoved)}
                    >
                      ✕
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </StatusGate>
    </div>
  );
}
