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
import { fmt } from "@/lib/format";
import { PeriodFilter } from "./PeriodFilter";
import type { PeriodPreset } from "./PeriodFilter";
import { StatusGate } from "./StatusGate";
import { TrendChart } from "./TrendChart";

export function HistoryScreen() {
  const { state, dispatch } = useAppStore();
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
        <h1 className="text-2xl font-bold">Histórico</h1>
        <PeriodFilter value={preset} onChange={setPreset} />
      </div>
      <StatusGate>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-600">IQD-R do período (consumo agregado)</p>
            <p className="text-3xl font-bold text-brand-700">
              {iqd.pooled.status === "ok" ? fmt(roundTo(iqd.pooled.totalScore, 1), 1) : "—"}
            </p>
            <p className="text-xs text-stone-500">
              {iqd.daysWithIntake} de {iqd.daysInPeriod} dias com registro
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-600">Peso mais recente</p>
            <p className="text-3xl font-bold">{latest ? `${fmt(latest.weightKg, 1)} kg` : "—"}</p>
            <p className="text-xs text-stone-500">
              {bmi
                ? `IMC ${fmt(roundTo(bmi.bmi, 1), 1)} kg/m²`
                : "Informe altura e idade no perfil para o IMC."}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-600">Água: média nos dias registrados</p>
            <p className="text-3xl font-bold text-sky-900">
              {waterAvg === null ? "—" : `${fmt(waterAvg)} ml`}
            </p>
          </div>
        </div>

        <TrendChart
          title="IQD-R por dia (pontos de 0 a 100)"
          unit="pontos"
          yMin={0}
          yMax={100}
          points={iqd.daily.map((d) => ({
            date: d.date,
            value: d.result.status === "ok" ? d.result.totalScore : null,
          }))}
        />
        <TrendChart
          title="Peso (kg)"
          unit="kg"
          points={dates.map((d) => ({ date: d, value: weightByDate.get(d) ?? null }))}
        />
        <TrendChart
          title="Água por dia (ml)"
          unit="ml"
          decimals={0}
          yMin={0}
          points={dates.map((d) => ({ date: d, value: state.hydrationMlByDate[d] ?? null }))}
        />

        <section aria-labelledby="peso" className="rounded-xl border border-stone-200 bg-white p-4">
          <h2 id="peso" className="text-lg font-semibold">
            Registrar peso
          </h2>
          <form
            className="mt-2 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const kg = Number(wKg.replace(",", "."));
              dispatch((s) => recordWeight(s, wDate, kg), "Peso registrado.");
              setWKg("");
            }}
          >
            <label className="text-sm">
              Data
              <input
                type="date"
                value={wDate}
                max={today}
                onChange={(e) => setWDate(e.target.value)}
                className="mt-1 block rounded-md border border-stone-300 px-2 py-2"
              />
            </label>
            <label className="text-sm">
              Peso (kg)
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
              Salvar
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
                      {w.date.split("-").reverse().join("/")} · {fmt(w.weightKg, 1)} kg
                    </span>
                    <button
                      type="button"
                      className="text-stone-500 hover:text-stone-800"
                      aria-label={`Remover peso de ${w.date.split("-").reverse().join("/")}`}
                      onClick={() =>
                        dispatch((s) => removeWeight(s, w.date), "Registro de peso removido.")
                      }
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
