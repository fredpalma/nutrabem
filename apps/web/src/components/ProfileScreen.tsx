"use client";

import { ACTIVITY_FACTORS, roundTo } from "@nutrabem/core";
import type { ActivityLevel, EquationSex } from "@nutrabem/core";
import { bmiFor, energySuggestionFor, energyTargetFor } from "@/application/profile";
import { useAppStore } from "@/application/store";
import type { ProfileData } from "@/application/types";
import { StatusGate } from "./StatusGate";
import { useI18n } from "@/i18n/I18nProvider";

const input = "mt-1 w-full rounded-md border border-stone-300 px-3 py-2";

export function ProfileScreen() {
  const { state, dispatch } = useAppStore();
  const { t, fmt } = useI18n();
  const m = t.profile;
  const p = state.profile;
  const num = (v: string): number | undefined => {
    const n = Number(v.replace(",", "."));
    return v.trim() === "" || !Number.isFinite(n) || n <= 0 ? undefined : n;
  };
  const optional = <K extends keyof ProfileData>(k: K, v: ProfileData[K] | undefined) =>
    dispatch((s) => {
      const next = { ...s.profile };
      if (v === undefined) delete next[k];
      else next[k] = v;
      return { ...s, profile: next };
    });

  const bmi = bmiFor(p);
  const suggestion = energySuggestionFor(p);
  const target = energyTargetFor(p);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{m.title}</h1>
      <StatusGate>
        <form
          className="grid gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2"
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="text-sm font-medium">
            {m.weight}
            <input
              className={input}
              inputMode="decimal"
              defaultValue={p.weightKg ?? ""}
              onBlur={(e) => optional("weightKg", num(e.target.value))}
            />
          </label>
          <label className="text-sm font-medium">
            {m.height}
            <input
              className={input}
              inputMode="decimal"
              defaultValue={p.heightCm ?? ""}
              onBlur={(e) => optional("heightCm", num(e.target.value))}
            />
          </label>
          <label className="text-sm font-medium">
            {m.age}
            <input
              className={input}
              inputMode="numeric"
              defaultValue={p.ageYears ?? ""}
              onBlur={(e) => optional("ageYears", num(e.target.value))}
            />
          </label>
          <label className="text-sm font-medium">
            {m.sex}
            <select
              className={input}
              value={p.sex ?? ""}
              onChange={(e) =>
                optional("sex", (e.target.value || undefined) as EquationSex | undefined)
              }
            >
              <option value="">{m.sexNone}</option>
              <option value="feminino">{m.female}</option>
              <option value="masculino">{m.male}</option>
            </select>
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            {m.activity}
            <select
              className={input}
              value={p.activity ?? ""}
              onChange={(e) =>
                optional("activity", (e.target.value || undefined) as ActivityLevel | undefined)
              }
            >
              <option value="">{m.select}</option>
              {(Object.keys(ACTIVITY_FACTORS) as ActivityLevel[]).map((a) => (
                <option key={a} value={a}>
                  {m.activityLevels[a]} ({m.factor} {fmt(ACTIVITY_FACTORS[a], 3)})
                </option>
              ))}
            </select>
          </label>
        </form>

        <section aria-labelledby="imc" className="rounded-xl border border-stone-200 bg-white p-4">
          <h2 id="imc" className="text-lg font-semibold">
            {m.bmiTitle}
          </h2>
          {bmi ? (
            <p>
              <strong>{fmt(roundTo(bmi.bmi, 1), 1)} kg/m²</strong>
              {bmi.category ? ` · ${m.bmiCategories[bmi.category]}` : ""}
              <span className="block text-xs text-stone-500">{m.bmiCriteria[bmi.criterion]}</span>
            </p>
          ) : (
            <p className="text-sm text-stone-600">{m.bmiMissing}</p>
          )}
        </section>

        <section
          aria-labelledby="meta"
          className="rounded-xl border border-stone-200 bg-white p-4 space-y-3"
        >
          <h2 id="meta" className="text-lg font-semibold">
            {m.energyTitle}
          </h2>
          {suggestion ? (
            <p className="text-sm">
              {m.suggestion} <strong>{fmt(suggestion.totalKcal)} kcal</strong> = {m.bmr}{" "}
              {fmt(suggestion.bmrKcal)} kcal × {m.factor} {fmt(suggestion.activityFactor, 3)}.
              <span className="block text-xs text-stone-500">
                {suggestion.source} {m.disclaimer}
              </span>
            </p>
          ) : (
            <p className="text-sm text-stone-600">{m.completeProfile}</p>
          )}
          <label className="block text-sm font-medium">
            {m.manualTarget}
            <input
              className={input}
              inputMode="numeric"
              defaultValue={p.manualEnergyKcal ?? ""}
              onBlur={(e) => optional("manualEnergyKcal", num(e.target.value))}
            />
          </label>
          {target && (
            <p className="text-sm">
              {m.inUse} <strong>{fmt(target.kcal)} kcal</strong> (
              {target.source === "manual" ? m.manual : m.fromEquation}).
            </p>
          )}
        </section>
      </StatusGate>
    </div>
  );
}
