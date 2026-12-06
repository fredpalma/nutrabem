"use client";

import { useMemo } from "react";
import { IQD_R_2011, roundTo } from "@nutrabem/core";
import type { ComponentResult } from "@nutrabem/core";
import { iqdForDate } from "@/application/diary";
import { useAppStore } from "@/application/store";
import { useCatalog } from "@/application/useCatalog";
import { useSelectedDate } from "@/lib/useSelectedDate";
import { DateNav } from "./DateNav";
import { StatusGate } from "./StatusGate";
import { ScrollRegion } from "./ScrollRegion";
import { useI18n } from "@/i18n/I18nProvider";

function ComponentRow({ c }: { c: ComponentResult }) {
  const { t, fmt } = useI18n();
  const m = t.iqdPanel;
  const unit = t.units[c.unit];
  const label = t.iqdComponents[c.id];
  const pct = (c.score / c.maxScore) * 100;
  const refText =
    c.kind === "adequacao"
      ? m.refAtLeast(`${fmt(c.reference, 1)} ${unit}`)
      : m.refAtMost(`${fmt(c.reference, c.unit === "g/1000kcal" ? 2 : 0)} ${unit}`);
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium">{label}</span>
        <span className="text-sm tabular-nums">
          {fmt(roundTo(c.score, 1), 1)} / {c.maxScore}
        </span>
      </div>
      <div
        role="meter"
        aria-label={m.scoreOf(label)}
        aria-valuemin={0}
        aria-valuemax={c.maxScore}
        aria-valuenow={roundTo(c.score, 1)}
        className="mt-1 h-2 w-full overflow-hidden rounded-full bg-stone-100"
      >
        <div className="h-full bg-brand-600" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-stone-600">
        {m.intake} {fmt(c.observed, 2)} {unit}
        {c.portions !== undefined ? ` (${m.portionsDay(fmt(c.portions, 1))})` : ""} · {refText}
      </p>
    </li>
  );
}

export function IqdPanel() {
  const { state } = useAppStore();
  const { t, fmt } = useI18n();
  const m = t.iqdPanel;
  const [date, setDate] = useSelectedDate();
  const catalog = useCatalog();
  const result = useMemo(() => iqdForDate(state, date, catalog.byId), [state, date, catalog]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.iqdSummary.title}</h1>
        <DateNav date={date} onChange={setDate} />
      </div>
      <StatusGate>
        {result.status !== "ok" ? (
          <p className="rounded-md bg-white p-4 text-stone-600">{m.noEnergy}</p>
        ) : (
          <>
            <section
              aria-labelledby="iqd-total"
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <h2 id="iqd-total" className="text-lg font-semibold">
                {m.total(fmt(roundTo(result.totalScore, 1), 1))}
              </h2>
              <p className="text-sm text-stone-600">
                {m.kcalDay(fmt(result.totalKcal))} {m.perThousand}
              </p>
              <div className="mt-2 grid gap-x-8 md:grid-cols-2">
                <div>
                  <h3 className="mt-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
                    {m.adequacy}
                  </h3>
                  <ul className="divide-y divide-stone-100">
                    {result.components
                      .filter((c) => c.kind === "adequacao")
                      .map((c) => (
                        <ComponentRow key={c.id} c={c} />
                      ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mt-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
                    {m.moderation}
                  </h3>
                  <ul className="divide-y divide-stone-100">
                    {result.components
                      .filter((c) => c.kind === "moderacao")
                      .map((c) => (
                        <ComponentRow key={c.id} c={c} />
                      ))}
                  </ul>
                </div>
              </div>
            </section>

            <section
              aria-labelledby="transparencia"
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <h2 id="transparencia" className="text-lg font-semibold">
                {m.transparency}
              </h2>
              <p className="text-sm text-stone-600">{m.transparencyIntro}</p>
              <ScrollRegion label={m.tableRegion} className="mt-3">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">{m.tableCaption}</caption>
                  <thead className="border-b border-stone-200 text-stone-600">
                    <tr>
                      <th scope="col" className="py-2 pr-3">
                        {m.food}
                      </th>
                      <th scope="col" className="py-2 pr-3">
                        {m.quantity}
                      </th>
                      <th scope="col" className="py-2 pr-3">
                        {m.group}
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right">
                        {m.portions}
                      </th>
                      <th scope="col" className="py-2">
                        {m.why}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {result.items.flatMap((it) =>
                      (it.groups.length > 0
                        ? it.groups
                        : [
                            {
                              group: null,
                              kcal: it.nutrients.energyKcal,
                              portions: 0,
                              rationale: "",
                            },
                          ]
                      ).map((g, i) => (
                        <tr key={`${it.itemId}-${g.group ?? "none"}`}>
                          <th scope="row" className="py-2 pr-3 font-normal">
                            {i === 0 ? it.foodName : ""}
                          </th>
                          <td className="py-2 pr-3 tabular-nums">
                            {i === 0
                              ? `${fmt(it.grams)} g · ${fmt(it.nutrients.energyKcal)} kcal`
                              : ""}
                          </td>
                          <td className="py-2 pr-3">
                            {g.group ? t.foodGroups[g.group] : m.noGroup}
                          </td>
                          <td className="py-2 pr-3 text-right tabular-nums">
                            {g.group ? fmt(g.portions, 2) : "—"}
                          </td>
                          <td className="py-2 text-stone-600">
                            {g.group
                              ? g.rationale
                              : it.nutrients.sofaasKcal > 0
                                ? m.sofaas
                                : m.energyOnly}
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </ScrollRegion>
              {result.legumeReallocation.excessKcal > 0 && (
                <p className="mt-3 text-sm text-stone-700">
                  {m.legumeRule(
                    result.legumeReallocation.usedForMeatKcal > 0
                      ? fmt(result.legumeReallocation.usedForMeatKcal)
                      : null,
                    fmt(result.legumeReallocation.excessAsVegetablePortions, 2),
                  )}
                </p>
              )}
            </section>

            <footer className="text-xs text-stone-500">
              {m.footer(result.engineVersion, `${result.parametersId} ${result.parametersVersion}`)}{" "}
              {IQD_R_2011.reference}
            </footer>
          </>
        )}
      </StatusGate>
    </div>
  );
}
