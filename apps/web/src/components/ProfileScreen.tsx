"use client";

import { ACTIVITY_FACTORS, roundTo } from "@nutrabem/core";
import type { ActivityLevel, BmiCategory, EquationSex } from "@nutrabem/core";
import { bmiFor, energySuggestionFor, energyTargetFor } from "@/application/profile";
import { useAppStore } from "@/application/store";
import type { ProfileData } from "@/application/types";
import { fmt } from "@/lib/format";
import { StatusGate } from "./StatusGate";

const BMI_LABEL: Record<BmiCategory, string> = {
  BAIXO_PESO: "Baixo peso",
  EUTROFIA: "Adequado (eutrofia)",
  SOBREPESO: "Sobrepeso",
  OBESIDADE_I: "Obesidade grau I",
  OBESIDADE_II: "Obesidade grau II",
  OBESIDADE_III: "Obesidade grau III",
};

const ACTIVITY_LABEL: Record<ActivityLevel, string> = {
  sedentario: "Sedentário",
  leve: "Levemente ativo",
  moderado: "Moderadamente ativo",
  intenso: "Muito ativo",
  muito_intenso: "Extremamente ativo",
};

const input = "mt-1 w-full rounded-md border border-stone-300 px-3 py-2";

export function ProfileScreen() {
  const { state, dispatch } = useAppStore();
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
      <h1 className="text-2xl font-bold">Perfil e metas</h1>
      <StatusGate>
        <form
          className="grid gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2"
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="text-sm font-medium">
            Peso (kg)
            <input
              className={input}
              inputMode="decimal"
              defaultValue={p.weightKg ?? ""}
              onBlur={(e) => optional("weightKg", num(e.target.value))}
            />
          </label>
          <label className="text-sm font-medium">
            Altura (cm)
            <input
              className={input}
              inputMode="decimal"
              defaultValue={p.heightCm ?? ""}
              onBlur={(e) => optional("heightCm", num(e.target.value))}
            />
          </label>
          <label className="text-sm font-medium">
            Idade (anos)
            <input
              className={input}
              inputMode="numeric"
              defaultValue={p.ageYears ?? ""}
              onBlur={(e) => optional("ageYears", num(e.target.value))}
            />
          </label>
          <label className="text-sm font-medium">
            Sexo para a equação de energia
            <select
              className={input}
              value={p.sex ?? ""}
              onChange={(e) =>
                optional("sex", (e.target.value || undefined) as EquationSex | undefined)
              }
            >
              <option value="">Prefiro não informar</option>
              <option value="feminino">Feminino</option>
              <option value="masculino">Masculino</option>
            </select>
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Nível de atividade física
            <select
              className={input}
              value={p.activity ?? ""}
              onChange={(e) =>
                optional("activity", (e.target.value || undefined) as ActivityLevel | undefined)
              }
            >
              <option value="">Selecione</option>
              {(Object.keys(ACTIVITY_FACTORS) as ActivityLevel[]).map((a) => (
                <option key={a} value={a}>
                  {ACTIVITY_LABEL[a]} (fator {ACTIVITY_FACTORS[a]})
                </option>
              ))}
            </select>
          </label>
        </form>

        <section aria-labelledby="imc" className="rounded-xl border border-stone-200 bg-white p-4">
          <h2 id="imc" className="text-lg font-semibold">
            IMC
          </h2>
          {bmi ? (
            <p>
              <strong>{fmt(roundTo(bmi.bmi, 1), 1)} kg/m²</strong>
              {bmi.category ? ` · ${BMI_LABEL[bmi.category]}` : ""}
              <span className="block text-xs text-stone-500">{bmi.note}</span>
            </p>
          ) : (
            <p className="text-sm text-stone-600">Informe peso, altura e idade para calcular.</p>
          )}
        </section>

        <section
          aria-labelledby="meta"
          className="rounded-xl border border-stone-200 bg-white p-4 space-y-3"
        >
          <h2 id="meta" className="text-lg font-semibold">
            Meta energética diária
          </h2>
          {suggestion ? (
            <p className="text-sm">
              Sugestão inicial: <strong>{fmt(suggestion.totalKcal)} kcal</strong> = TMB{" "}
              {fmt(suggestion.bmrKcal)} kcal × fator {suggestion.activityFactor}.
              <span className="block text-xs text-stone-500">
                {suggestion.source} {suggestion.disclaimer}
              </span>
            </p>
          ) : (
            <p className="text-sm text-stone-600">
              Complete o perfil (adultos) para ver uma sugestão transparente, ou defina sua meta
              abaixo.
            </p>
          )}
          <label className="block text-sm font-medium">
            Meta definida por você ou pelo(a) nutricionista (kcal)
            <input
              className={input}
              inputMode="numeric"
              defaultValue={p.manualEnergyKcal ?? ""}
              onBlur={(e) => optional("manualEnergyKcal", num(e.target.value))}
            />
          </label>
          {target && (
            <p className="text-sm">
              Meta em uso: <strong>{fmt(target.kcal)} kcal</strong> (
              {target.source === "manual" ? "definida manualmente" : "sugestão da equação"}).
            </p>
          )}
        </section>
      </StatusGate>
    </div>
  );
}
