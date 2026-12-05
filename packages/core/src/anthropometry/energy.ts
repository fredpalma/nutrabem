import { DomainError } from "../shared/errors";

/** Sexo usado na equação preditiva (variável fisiológica da equação). */
export type EquationSex = "feminino" | "masculino";

export type ActivityLevel = "sedentario" | "leve" | "moderado" | "intenso" | "muito_intenso";

/**
 * Fatores de atividade usuais na prática clínica para multiplicar a TMB.
 * São parâmetros configuráveis; o profissional pode prescrever outro valor.
 */
export const ACTIVITY_FACTORS: Readonly<Record<ActivityLevel, number>> = {
  sedentario: 1.2,
  leve: 1.375,
  moderado: 1.55,
  intenso: 1.725,
  muito_intenso: 1.9,
};

export const MIFFLIN_SOURCE = "Mifflin MD, St Jeor ST et al. Am J Clin Nutr 1990;51(2):241-7.";

export interface EnergyEstimate {
  readonly bmrKcal: number;
  readonly activityFactor: number;
  readonly totalKcal: number;
  readonly method: "MIFFLIN_ST_JEOR_1990";
  readonly source: string;
  /** Lembrete exibido ao usuário: é uma estimativa inicial, ajustável. */
  readonly disclaimer: string;
}

/** TMB (kcal/dia) por Mifflin-St Jeor. */
export function mifflinStJeorBmr(
  sex: EquationSex,
  weightKg: number,
  heightCm: number,
  ageYears: number,
): number {
  const valid = [weightKg, heightCm, ageYears].every((v) => Number.isFinite(v) && v > 0);
  if (!valid) throw new DomainError("INVALID_ANTHROPOMETRY", "Peso, altura e idade devem ser > 0.");
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  return sex === "masculino" ? base + 5 : base - 161;
}

export function estimateEnergyRequirement(input: {
  readonly sex: EquationSex;
  readonly weightKg: number;
  readonly heightCm: number;
  readonly ageYears: number;
  readonly activity: ActivityLevel;
}): EnergyEstimate {
  const bmrKcal = mifflinStJeorBmr(input.sex, input.weightKg, input.heightCm, input.ageYears);
  const activityFactor = ACTIVITY_FACTORS[input.activity];
  return {
    bmrKcal,
    activityFactor,
    totalKcal: bmrKcal * activityFactor,
    method: "MIFFLIN_ST_JEOR_1990",
    source: MIFFLIN_SOURCE,
    disclaimer:
      "Estimativa inicial para adultos. Ajuste manualmente ou siga a prescrição do(a) nutricionista.",
  };
}
