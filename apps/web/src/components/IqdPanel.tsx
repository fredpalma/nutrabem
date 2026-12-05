"use client";

import { useMemo } from "react";
import { FOOD_GROUP_LABELS, IQD_R_2011, roundTo } from "@nutrabem/core";
import type { ComponentResult } from "@nutrabem/core";
import { iqdForDate } from "@/application/diary";
import { useAppStore } from "@/application/store";
import { useCatalog } from "@/application/useCatalog";
import { fmt } from "@/lib/format";
import { useSelectedDate } from "@/lib/useSelectedDate";
import { DateNav } from "./DateNav";
import { StatusGate } from "./StatusGate";
import { ScrollRegion } from "./ScrollRegion";

const UNIT_LABEL: Record<ComponentResult["unit"], string> = {
  "porções/1000kcal": "porções/1.000 kcal",
  "%VET": "% da energia",
  "g/1000kcal": "g/1.000 kcal",
};

function ComponentRow({ c }: { c: ComponentResult }) {
  const pct = (c.score / c.maxScore) * 100;
  const refText =
    c.kind === "adequacao"
      ? `referência: ${fmt(c.reference, 1)} ${UNIT_LABEL[c.unit]} ou mais`
      : `referência: até ${fmt(c.reference, c.unit === "g/1000kcal" ? 2 : 0)} ${UNIT_LABEL[c.unit]}`;
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium">{c.label}</span>
        <span className="text-sm tabular-nums">
          {fmt(roundTo(c.score, 1), 1)} / {c.maxScore}
        </span>
      </div>
      <div
        role="meter"
        aria-label={`${c.label}: pontuação`}
        aria-valuemin={0}
        aria-valuemax={c.maxScore}
        aria-valuenow={roundTo(c.score, 1)}
        className="mt-1 h-2 w-full overflow-hidden rounded-full bg-stone-100"
      >
        <div className="h-full bg-brand-600" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-stone-600">
        Consumo: {fmt(c.observed, 2)} {UNIT_LABEL[c.unit]}
        {c.portions !== undefined ? ` (${fmt(c.portions, 1)} porções no dia)` : ""} · {refText}
      </p>
    </li>
  );
}

export function IqdPanel() {
  const { state } = useAppStore();
  const [date, setDate] = useSelectedDate();
  const catalog = useCatalog();
  const result = useMemo(() => iqdForDate(state, date, catalog.byId), [state, date, catalog]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Qualidade da dieta (IQD-R)</h1>
        <DateNav date={date} onChange={setDate} />
      </div>
      <StatusGate>
        {result.status !== "ok" ? (
          <p className="rounded-md bg-white p-4 text-stone-600">{result.reason}</p>
        ) : (
          <>
            <section
              aria-labelledby="iqd-total"
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <h2 id="iqd-total" className="text-lg font-semibold">
                Total: {fmt(roundTo(result.totalScore, 1), 1)} de 100 pontos
              </h2>
              <p className="text-sm text-stone-600">
                {fmt(result.totalKcal)} kcal no dia. Os grupos são avaliados por 1.000 kcal, então o
                índice reflete a <em>composição</em> da dieta, não a quantidade total.
              </p>
              <div className="mt-2 grid gap-x-8 md:grid-cols-2">
                <div>
                  <h3 className="mt-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
                    Adequação (quanto mais, melhor até a referência)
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
                    Moderação (quanto menos, melhor)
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
                Transparência de agrupamento
              </h2>
              <p className="text-sm text-stone-600">
                Em qual grupo cada alimento entrou, com quantas porções e por quê.
              </p>
              <ScrollRegion label="Tabela de agrupamento dos alimentos" className="mt-3">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Alimentos registrados e seus grupos</caption>
                  <thead className="border-b border-stone-200 text-stone-600">
                    <tr>
                      <th scope="col" className="py-2 pr-3">
                        Alimento
                      </th>
                      <th scope="col" className="py-2 pr-3">
                        Quantidade
                      </th>
                      <th scope="col" className="py-2 pr-3">
                        Grupo
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right">
                        Porções
                      </th>
                      <th scope="col" className="py-2">
                        Por quê
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {result.items.flatMap((t) =>
                      (t.groups.length > 0
                        ? t.groups
                        : [
                            {
                              group: null,
                              kcal: t.nutrients.energyKcal,
                              portions: 0,
                              rationale: "",
                            },
                          ]
                      ).map((g, i) => (
                        <tr key={`${t.itemId}-${g.group ?? "none"}`}>
                          <th scope="row" className="py-2 pr-3 font-normal">
                            {i === 0 ? t.foodName : ""}
                          </th>
                          <td className="py-2 pr-3 tabular-nums">
                            {i === 0
                              ? `${fmt(t.grams)} g · ${fmt(t.nutrients.energyKcal)} kcal`
                              : ""}
                          </td>
                          <td className="py-2 pr-3">
                            {g.group ? FOOD_GROUP_LABELS[g.group] : "Nenhum grupo de adequação"}
                          </td>
                          <td className="py-2 pr-3 text-right tabular-nums">
                            {g.group ? fmt(g.portions, 2) : "—"}
                          </td>
                          <td className="py-2 text-stone-600">
                            {g.group
                              ? g.rationale
                              : t.nutrients.sofaasKcal > 0
                                ? "Energia de açúcar de adição/gordura sólida: conta em Gord_AA."
                                : "Contribui só para energia total e nutrientes."}
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </ScrollRegion>
              {result.legumeReallocation.excessKcal > 0 && (
                <p className="mt-3 text-sm text-stone-700">
                  Regra das leguminosas:{" "}
                  {result.legumeReallocation.usedForMeatKcal > 0
                    ? `${fmt(result.legumeReallocation.usedForMeatKcal)} kcal de leguminosas completaram o grupo de carnes e o excedente`
                    : "o grupo de carnes já estava completo, então as leguminosas"}{" "}
                  ({fmt(result.legumeReallocation.excessAsVegetablePortions, 2)} porção) contaram
                  como vegetal.
                </p>
              )}
            </section>

            <footer className="text-xs text-stone-500">
              Motor {result.engineVersion} · Parâmetros {result.parametersId}{" "}
              {result.parametersVersion}. Referência: {IQD_R_2011.reference}
            </footer>
          </>
        )}
      </StatusGate>
    </div>
  );
}
