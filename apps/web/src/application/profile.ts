import { classifyBmi, estimateEnergyRequirement } from "@nutrabem/core";
import type { BmiResult, EnergyEstimate } from "@nutrabem/core";
import type { ProfileData } from "./types";

export function bmiFor(p: ProfileData): BmiResult | null {
  if (!p.weightKg || !p.heightCm || p.ageYears === undefined) return null;
  return classifyBmi(p.weightKg, p.heightCm, p.ageYears);
}

export function energySuggestionFor(p: ProfileData): EnergyEstimate | null {
  if (!p.weightKg || !p.heightCm || !p.ageYears || !p.sex || !p.activity) return null;
  if (p.ageYears < 18) return null; // equação validada para adultos
  return estimateEnergyRequirement({
    sex: p.sex,
    weightKg: p.weightKg,
    heightCm: p.heightCm,
    ageYears: p.ageYears,
    activity: p.activity,
  });
}

/** Meta vigente: manual/prescrição tem precedência sobre a sugestão da equação. */
export function energyTargetFor(
  p: ProfileData,
): { kcal: number; source: "manual" | "sugestao" } | null {
  if (p.manualEnergyKcal && p.manualEnergyKcal > 0)
    return { kcal: p.manualEnergyKcal, source: "manual" };
  const s = energySuggestionFor(p);
  return s ? { kcal: Math.round(s.totalKcal), source: "sugestao" } : null;
}
