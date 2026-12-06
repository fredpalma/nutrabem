"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import type { Food } from "@nutrabem/core";
import { normalize } from "@/application/diary";
import type { DayRow } from "@/application/research";
import { MEALS } from "@/application/types";
import type { MealType } from "@/application/types";
import { TACO_FOODS } from "@/data/taco";
import { api } from "@/infrastructure/api";
import { card, input, primary } from "./ui";
import { ScrollRegion } from "./ScrollRegion";
import type { Messages } from "@/i18n";
import { Link } from "@/i18n/Link";
import { useI18n } from "@/i18n/I18nProvider";

interface Summary {
  readonly patient: string;
  readonly profile: Record<string, string | number | null>;
  readonly days: readonly DayRow[];
  readonly pendingPrescriptions: number;
}

interface DraftItem {
  readonly food: Food;
  readonly grams: number;
}

function FoodPicker({ onPick }: { onPick: (f: Food) => void }) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const n = normalize(q);
    if (n.length < 2) return [];
    return TACO_FOODS.filter((f) => normalize(f.name).includes(n)).slice(0, 8);
  }, [q]);
  return (
    <div>
      <label className="block text-sm font-medium">
        {t.patient.searchFood}
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoComplete="off"
          className={input}
        />
      </label>
      {results.length > 0 ? (
        <ul className="mt-1 flex flex-wrap gap-1">
          {results.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(f);
                  setQ("");
                }}
                className="rounded border border-stone-300 px-2 py-1 text-sm hover:bg-brand-50"
              >
                + {f.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PrescriptionForm({ linkId, onSent }: { linkId: string; onSent: () => void }) {
  const { t } = useI18n();
  const m = t.patient;
  const [kcal, setKcal] = useState("");
  const [note, setNote] = useState("");
  const [comboName, setComboName] = useState("");
  const [meal, setMeal] = useState<MealType | "">("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = {
      ...(kcal.trim() ? { energyKcal: Number(kcal) } : {}),
      ...(note.trim() ? { note } : {}),
      combos:
        items.length > 0
          ? [
              {
                name: comboName.trim() || m.defaultCombo,
                ...(meal ? { defaultMeal: meal } : {}),
                items: items.map((i) => ({ foodId: i.food.id, grams: i.grams })),
              },
            ]
          : [],
    };
    const r = await api(`/api/pro/pacientes/${encodeURIComponent(linkId)}`, {
      method: "POST",
      body,
    });
    if (!r.ok) return setMsg({ kind: "erro", text: r.error });
    setMsg({ kind: "ok", text: m.sent });
    setKcal("");
    setNote("");
    setComboName("");
    setItems([]);
    onSent();
  };

  return (
    <form onSubmit={(e) => void submit(e)} className={card} aria-labelledby="prescrever">
      <h2 id="prescrever" className="text-lg font-semibold">
        {m.prescribeTitle}
      </h2>
      <label className="block text-sm font-medium">
        {m.energy}
        <input
          type="number"
          inputMode="numeric"
          min={800}
          max={6000}
          value={kcal}
          onChange={(e) => setKcal(e.target.value)}
          className={`${input} max-w-40`}
        />
      </label>
      <fieldset className="space-y-2 rounded-md border border-stone-200 p-3">
        <legend className="px-1 text-sm font-semibold">{m.combo}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            {m.comboName}
            <input
              value={comboName}
              onChange={(e) => setComboName(e.target.value)}
              className={input}
            />
          </label>
          <label className="block text-sm font-medium">
            {m.meal}
            <select
              value={meal}
              onChange={(e) => setMeal(e.target.value as MealType | "")}
              className={input}
            >
              <option value="">{m.anyMeal}</option>
              {MEALS.map((ml) => (
                <option key={ml.id} value={ml.id}>
                  {t.meals[ml.id]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <FoodPicker
          onPick={(food) =>
            setItems((xs) =>
              xs.some((x) => x.food.id === food.id) ? xs : [...xs, { food, grams: 100 }],
            )
          }
        />
        {items.length > 0 ? (
          <ul className="space-y-1">
            {items.map((it) => (
              <li key={it.food.id} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="min-w-48 flex-1">{it.food.name}</span>
                <label className="flex items-center gap-1">
                  <span className="sr-only">{m.gramsOf(it.food.name)}</span>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={it.grams}
                    onChange={(e) =>
                      setItems((xs) =>
                        xs.map((x) =>
                          x.food.id === it.food.id ? { ...x, grams: Number(e.target.value) } : x,
                        ),
                      )
                    }
                    className="w-24 rounded-md border border-stone-300 px-2 py-1"
                  />
                  g
                </label>
                <button
                  type="button"
                  onClick={() => setItems((xs) => xs.filter((x) => x.food.id !== it.food.id))}
                  className="text-red-800 underline"
                >
                  {m.remove}
                  <span className="sr-only"> {it.food.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </fieldset>
      <label className="block text-sm font-medium">
        {m.note}
        <textarea
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={input}
        />
      </label>
      <button type="submit" disabled={!kcal.trim() && items.length === 0} className={primary}>
        {m.send}
      </button>
      <p
        role={msg?.kind === "erro" ? "alert" : "status"}
        className={`text-sm ${msg?.kind === "erro" ? "text-red-700" : "text-brand-700"}`}
      >
        {msg?.text ?? ""}
      </p>
    </form>
  );
}

const PROFILE_KEYS = [
  "weightKg",
  "heightCm",
  "ageYears",
  "sex",
  "bmi",
  "bmiCategory",
  "energyTargetKcal",
  "energyTargetSource",
] as const;

export function PatientScreen() {
  const linkId = useSearchParams().get("vinculo") ?? "";
  const { t, fmt: formatNumber, fmtDate } = useI18n();
  const m = t.patient;
  const [days, setDays] = useState(14);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const r = await api<Summary>(`/api/pro/pacientes/${encodeURIComponent(linkId)}?dias=${days}`);
    if (r.ok) {
      setSummary(r.data);
      setError("");
    } else setError(r.error);
  }, [linkId, days]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga vinda do servidor
    void load();
  }, [load]);

  if (error) {
    return (
      <p role="alert" className={card}>
        {error}{" "}
        <Link href="/pro" className="text-brand-700 underline">
          {m.back}
        </Link>
      </p>
    );
  }
  if (!summary) return <p role="status">{m.loading}</p>;

  const profileValue = (k: (typeof PROFILE_KEYS)[number]): string => {
    const v = summary.profile[k];
    if (v === null || v === undefined) return "—";
    if (k === "sex") return v === "feminino" ? t.profile.female : t.profile.male;
    if (k === "bmiCategory")
      return t.profile.bmiCategories[v as keyof Messages["profile"]["bmiCategories"]] ?? String(v);
    if (k === "energyTargetSource")
      return v === "manual" ? t.profile.manual : t.profile.fromEquation;
    return typeof v === "number" ? formatNumber(v, k === "bmi" ? 1 : 0) : v;
  };
  const withData = summary.days.filter((d) => d.status === "ok");
  const mean =
    withData.length > 0
      ? withData.reduce((s, d) => s + (d.iqdTotal ?? 0), 0) / withData.length
      : null;

  return (
    <div className="space-y-6">
      <p>
        <Link href="/pro" className="text-brand-700 underline">
          ← {t.pro.patients}
        </Link>
      </p>
      <h1 className="text-2xl font-bold">{summary.patient}</h1>
      <section className={card} aria-labelledby="perfil-paciente">
        <h2 id="perfil-paciente" className="text-lg font-semibold">
          {m.profile}
        </h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
          {PROFILE_KEYS.map((k) => (
            <div key={k}>
              <dt className="text-stone-600">{m.profileLabels[k]}</dt>
              <dd className="font-medium">{profileValue(k)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className={card} aria-labelledby="dias-paciente">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="dias-paciente" className="text-lg font-semibold">
            {m.lastDays}
          </h2>
          <label className="text-sm">
            {t.period.legend}{" "}
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="rounded-md border border-stone-300 px-2 py-1"
            >
              {[7, 14, 30, 90].map((d) => (
                <option key={d} value={d}>
                  {m.days(d)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-sm">
          {t.history.daysWith(withData.length, summary.days.length)}
          {mean !== null ? ` · ${m.mean(formatNumber(mean, 1))}` : ""}
          {summary.pendingPrescriptions > 0 ? ` · ${m.pending(summary.pendingPrescriptions)}` : ""}
        </p>
        <ScrollRegion label={m.tableRegion}>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{m.tableCaption}</caption>
            <thead>
              <tr className="border-b border-stone-300">
                <th scope="col" className="py-1 pr-2">
                  {m.date}
                </th>
                <th scope="col" className="py-1 pr-2 text-right">
                  {m.energyCol}
                </th>
                <th scope="col" className="py-1 pr-2 text-right">
                  {m.protein}
                </th>
                <th scope="col" className="py-1 pr-2 text-right">
                  {m.fiber}
                </th>
                <th scope="col" className="py-1 pr-2 text-right">
                  {m.sodium}
                </th>
                <th scope="col" className="py-1 text-right">
                  IQD-R
                </th>
              </tr>
            </thead>
            <tbody>
              {[...summary.days].reverse().map((d) => (
                <tr key={d.date} className="border-b border-stone-100">
                  <th scope="row" className="py-1 pr-2 font-normal">
                    {fmtDate(d.date)}
                  </th>
                  {d.status === "ok" && d.nutrients ? (
                    <>
                      <td className="py-1 pr-2 text-right">
                        {formatNumber(d.nutrients.energyKcal, 0)}
                      </td>
                      <td className="py-1 pr-2 text-right">
                        {formatNumber(d.nutrients.proteinG, 1)}
                      </td>
                      <td className="py-1 pr-2 text-right">
                        {formatNumber(d.nutrients.fiberG, 1)}
                      </td>
                      <td className="py-1 pr-2 text-right">
                        {formatNumber(d.nutrients.sodiumMg, 0)}
                      </td>
                      <td className="py-1 text-right font-semibold">
                        {formatNumber(d.iqdTotal ?? 0, 1)}
                      </td>
                    </>
                  ) : (
                    <td colSpan={5} className="py-1 text-stone-500">
                      {t.chart.noRecord}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      </section>
      <PrescriptionForm linkId={linkId} onSent={() => void load()} />
    </div>
  );
}
