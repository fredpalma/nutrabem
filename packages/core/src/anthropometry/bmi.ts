import { DomainError } from "../shared/errors";

export type BmiCategory =
  "BAIXO_PESO" | "EUTROFIA" | "SOBREPESO" | "OBESIDADE_I" | "OBESIDADE_II" | "OBESIDADE_III";

export interface BmiResult {
  readonly bmi: number;
  readonly category: BmiCategory | null;
  readonly criterion: "OMS_ADULTO" | "LIPSCHITZ_IDOSO" | "NAO_APLICAVEL";
  readonly note?: string;
}

const WHO_ADULT = "OMS (WHO Technical Report Series 894, 2000) — adultos de 20 a 59 anos (SISVAN).";
const LIPSCHITZ =
  "Lipschitz DA, Prim Care 1994;21(1):55-67 — idosos ≥ 60 anos, critério adotado pelo SISVAN.";

/** IMC = peso (kg) / altura (m)². */
export function computeBmi(weightKg: number, heightCm: number): number {
  if (!(Number.isFinite(weightKg) && weightKg > 0 && Number.isFinite(heightCm) && heightCm > 0)) {
    throw new DomainError("INVALID_ANTHROPOMETRY", "Peso e altura devem ser positivos.");
  }
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/**
 * Classifica o IMC conforme a idade. Para menores de 20 anos o IMC isolado não
 * classifica estado nutricional (exige escore-z IMC/idade — fora do escopo da fase 1).
 */
export function classifyBmi(weightKg: number, heightCm: number, ageYears: number): BmiResult {
  const bmi = computeBmi(weightKg, heightCm);
  if (!(Number.isFinite(ageYears) && ageYears >= 0)) {
    throw new DomainError("INVALID_ANTHROPOMETRY", "Idade inválida.");
  }
  if (ageYears < 20) {
    return {
      bmi,
      category: null,
      criterion: "NAO_APLICAVEL",
      note: "Para menores de 20 anos, use IMC-para-idade (escore-z, curvas OMS).",
    };
  }
  if (ageYears >= 60) {
    const category: BmiCategory = bmi <= 22 ? "BAIXO_PESO" : bmi < 27 ? "EUTROFIA" : "SOBREPESO";
    return { bmi, category, criterion: "LIPSCHITZ_IDOSO", note: LIPSCHITZ };
  }
  const category: BmiCategory =
    bmi < 18.5
      ? "BAIXO_PESO"
      : bmi < 25
        ? "EUTROFIA"
        : bmi < 30
          ? "SOBREPESO"
          : bmi < 35
            ? "OBESIDADE_I"
            : bmi < 40
              ? "OBESIDADE_II"
              : "OBESIDADE_III";
  return { bmi, category, criterion: "OMS_ADULTO", note: WHO_ADULT };
}
