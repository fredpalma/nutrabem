"use client";

import { useMemo, useState } from "react";
import { IQD_R_2011, roundTo } from "@nutrabem/core";
import { todayLocal } from "@/application/diary";
import { diaryCsv, iqdDailyCsv, reportJson } from "@/application/reports";
import { useAppStore } from "@/application/store";
import { iqdForPeriod, lastNDays } from "@/application/tracking";
import { useCatalog } from "@/application/useCatalog";
import { downloadText } from "@/lib/download";
import { PeriodFilter } from "./PeriodFilter";
import type { PeriodPreset } from "./PeriodFilter";
import { DATA_SOURCES } from "@/data/fontes";
import { DataSources } from "./DataSources";
import { StatusGate } from "./StatusGate";
import { ScrollRegion } from "./ScrollRegion";
import { useI18n } from "@/i18n/I18nProvider";

export function ReportsScreen() {
  const { state } = useAppStore();
  const { t, fmt, fmtDate } = useI18n();
  const m = t.reports;
  const catalog = useCatalog();
  const [preset, setPreset] = useState<PeriodPreset>(7);
  const today = todayLocal(new Date());
  const period = useMemo(() => lastNDays(today, preset), [today, preset]);
  const result = useMemo(() => iqdForPeriod(state, period, catalog.byId), [state, period, catalog]);
  const pooled = result.pooled;
  const suffix = `${period.start}_${period.end}`;
  const btn =
    "rounded-md border border-brand-600 px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold">{m.title}</h1>
        <PeriodFilter value={preset} onChange={setPreset} />
      </div>
      <StatusGate>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            className={btn}
            onClick={() =>
              downloadText(
                `nutrabem-diario-${suffix}.csv`,
                diaryCsv(state, period, catalog.byId),
                "text/csv;charset=utf-8",
              )
            }
          >
            {m.diaryCsv}
          </button>
          <button
            type="button"
            className={btn}
            onClick={() =>
              downloadText(
                `nutrabem-iqd-diario-${suffix}.csv`,
                iqdDailyCsv(result),
                "text/csv;charset=utf-8",
              )
            }
          >
            {m.iqdCsv}
          </button>
          <button
            type="button"
            className={btn}
            onClick={() =>
              downloadText(
                `nutrabem-relatorio-${suffix}.json`,
                JSON.stringify(reportJson(result, period, new Date(), DATA_SOURCES), null, 2),
                "application/json",
              )
            }
          >
            {m.json}
          </button>
          <button
            type="button"
            className="rounded-md bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            onClick={() => window.print()}
          >
            {m.print}
          </button>
        </div>

        <article className="space-y-4 rounded-xl border border-stone-200 bg-white p-6 print:border-0 print:p-0">
          <header>
            <h2 className="text-xl font-bold">{m.heading}</h2>
            <p className="text-sm text-stone-600">
              {m.period(fmtDate(period.start), fmtDate(period.end))} ·{" "}
              {t.history.daysWith(result.daysWithIntake, result.daysInPeriod)}
            </p>
          </header>
          {pooled.status !== "ok" ? (
            <p className="text-stone-600">{m.empty}</p>
          ) : (
            <>
              <dl className="grid gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-sm text-stone-600">{m.pooled}</dt>
                  <dd className="text-2xl font-bold">
                    {fmt(roundTo(pooled.totalScore, 1), 1)} / 100
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-stone-600">{m.meanDaily}</dt>
                  <dd className="text-2xl font-bold">
                    {result.meanOfDailyScores === null
                      ? "—"
                      : fmt(roundTo(result.meanOfDailyScores, 1), 1)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-stone-600">{m.meanEnergy}</dt>
                  <dd className="text-2xl font-bold">
                    {fmt(pooled.totalKcal / Math.max(1, result.daysWithIntake))} kcal
                  </dd>
                </div>
              </dl>
              <ScrollRegion label={m.tableRegion}>
                <table className="w-full text-left text-sm">
                  <caption className="mb-2 text-left font-semibold">{m.componentsCaption}</caption>
                  <thead className="border-b border-stone-300">
                    <tr>
                      <th scope="col" className="py-1">
                        {m.component}
                      </th>
                      <th scope="col" className="py-1 text-right">
                        {m.intake}
                      </th>
                      <th scope="col" className="py-1 text-right">
                        {m.reference}
                      </th>
                      <th scope="col" className="py-1 text-right">
                        {m.points}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {pooled.components.map((c) => (
                      <tr key={c.id}>
                        <th scope="row" className="py-1 font-normal">
                          {t.iqdComponents[c.id]}
                        </th>
                        <td className="py-1 text-right tabular-nums">
                          {fmt(c.observed, 2)} {t.units[c.unit]}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {c.kind === "adequacao" ? "≥ " : "≤ "}
                          {fmt(c.reference, 2)}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {fmt(roundTo(c.score, 1), 1)} / {c.maxScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollRegion>
            </>
          )}
          <footer className="border-t border-stone-200 pt-3 text-xs text-stone-500">
            {m.footer(pooled.engineVersion, `${pooled.parametersId} ${pooled.parametersVersion}`)}{" "}
            {IQD_R_2011.reference}. {m.noIdentity}
            <div className="mt-3">
              <DataSources />
            </div>
          </footer>
        </article>
      </StatusGate>
    </div>
  );
}
