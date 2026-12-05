import { describe, expect, it } from "vitest";
import { DomainError } from "../shared/errors";
import { classifyBmi, computeBmi } from "./bmi";
import { estimateEnergyRequirement, mifflinStJeorBmr } from "./energy";

describe("IMC", () => {
  it("calcula kg/m²", () => {
    expect(computeBmi(70, 175)).toBeCloseTo(22.857142857, 8);
  });
  it.each([
    [50, 170, "BAIXO_PESO"],
    [65, 170, "EUTROFIA"],
    [80, 170, "SOBREPESO"],
    [95, 170, "OBESIDADE_I"],
    [110, 170, "OBESIDADE_II"],
    [120, 170, "OBESIDADE_III"],
  ])("adulto %d kg / %d cm → %s (OMS)", (w, h, cat) => {
    const r = classifyBmi(w, h, 35);
    expect(r.category).toBe(cat);
    expect(r.criterion).toBe("OMS_ADULTO");
  });
  it.each([
    [60, 170, "BAIXO_PESO"],
    [70, 170, "EUTROFIA"],
    [80, 170, "SOBREPESO"],
  ])("idoso %d kg / %d cm → %s (Lipschitz)", (w, h, cat) => {
    const r = classifyBmi(w, h, 70);
    expect(r.category).toBe(cat);
    expect(r.criterion).toBe("LIPSCHITZ_IDOSO");
  });
  it("não classifica menores de 20 anos pelo IMC isolado", () => {
    const r = classifyBmi(60, 165, 15);
    expect(r.category).toBeNull();
    expect(r.criterion).toBe("NAO_APLICAVEL");
  });
  it("rejeita entradas inválidas", () => {
    expect(() => computeBmi(0, 170)).toThrow(DomainError);
    expect(() => computeBmi(70, Number.NaN)).toThrow(DomainError);
    expect(() => classifyBmi(70, 170, -1)).toThrow(DomainError);
  });
});

describe("Energia (Mifflin-St Jeor)", () => {
  it("TMB por sexo da equação", () => {
    // 10×70 + 6,25×175 − 5×30 = 1643,75 (+5 masculino; −161 feminino)
    expect(mifflinStJeorBmr("masculino", 70, 175, 30)).toBeCloseTo(1648.75, 10);
    expect(mifflinStJeorBmr("feminino", 70, 175, 30)).toBeCloseTo(1482.75, 10);
  });
  it("aplica fator de atividade e traz fonte e aviso", () => {
    const r = estimateEnergyRequirement({
      sex: "feminino",
      weightKg: 60,
      heightCm: 165,
      ageYears: 40,
      activity: "moderado",
    });
    // 600 + 1031,25 − 200 − 161 = 1270,25 × 1,55
    expect(r.bmrKcal).toBeCloseTo(1270.25, 10);
    expect(r.totalKcal).toBeCloseTo(1968.8875, 10);
    expect(r.source).toMatch(/Mifflin/);
    expect(r.disclaimer).toMatch(/Estimativa/);
  });
  it("rejeita valores não positivos", () => {
    expect(() => mifflinStJeorBmr("feminino", 0, 160, 30)).toThrow(DomainError);
  });
});
