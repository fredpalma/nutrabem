import { describe, expect, it } from "vitest";
import { DomainError } from "../shared/errors";
import { syntheticFood } from "../test/fixtures";
import {
  kcalToPortions,
  nutrientsForGrams,
  per1000Kcal,
  resolveGrams,
  validateAllocations,
} from "./portions";
import type { Food } from "./types";

const leite = syntheticFood(
  "leite",
  60,
  "LEITE_DERIVADOS",
  { sodiumMg: 50 },
  {
    densityGPerMl: 1.03,
    measures: [{ id: "copo", label: "copo americano (200 ml)", grams: 206 }],
  },
);

describe("resolveGrams", () => {
  it("aceita gramas, ml (com densidade) e medidas caseiras", () => {
    expect(resolveGrams(leite, { unit: "g", amount: 150 })).toBe(150);
    expect(resolveGrams(leite, { unit: "ml", amount: 200 })).toBeCloseTo(206, 12);
    expect(resolveGrams(leite, { unit: "measure", measureId: "copo", amount: 1.5 })).toBe(309);
  });

  it("rejeita quantidade negativa/não finita, ml sem densidade e medida desconhecida", () => {
    expect(() => resolveGrams(leite, { unit: "g", amount: -1 })).toThrow(DomainError);
    expect(() => resolveGrams(leite, { unit: "g", amount: Number.NaN })).toThrow(DomainError);
    const semDensidade = syntheticFood("x", 10, null);
    expect(() => resolveGrams(semDensidade, { unit: "ml", amount: 10 })).toThrow(/densidade/);
    expect(() => resolveGrams(leite, { unit: "measure", measureId: "?", amount: 1 })).toThrow(
      /Medida/,
    );
  });
});

describe("nutrientsForGrams", () => {
  it("escala linearmente a composição por 100 g", () => {
    const n = nutrientsForGrams(leite.nutrients, 250);
    expect(n.energyKcal).toBe(150);
    expect(n.sodiumMg).toBe(125);
    expect(nutrientsForGrams(leite.nutrients, 0).energyKcal).toBe(0);
  });
  it("rejeita gramas inválidas", () => {
    expect(() => nutrientsForGrams(leite.nutrients, -5)).toThrow(DomainError);
  });
});

describe("validateAllocations", () => {
  const base = syntheticFood("mix", 100, null);
  const withAlloc = (allocations: Food["allocations"]): Food => ({ ...base, allocations });

  it("aceita alocação parcial (energia restante fica não alocada)", () => {
    expect(() =>
      validateAllocations(
        withAlloc([
          { group: "CEREAL_RAIZ_TUBERCULO", energyShare: 0.6, rationale: "massa" },
          { group: "LEITE_DERIVADOS", energyShare: 0.3, rationale: "queijo" },
        ]),
      ),
    ).not.toThrow();
  });

  it("rejeita soma > 100%, grupo repetido e fração fora de (0,1]", () => {
    expect(() =>
      validateAllocations(
        withAlloc([
          { group: "CARNE_OVO", energyShare: 0.7, rationale: "" },
          { group: "LEGUMINOSA", energyShare: 0.4, rationale: "" },
        ]),
      ),
    ).toThrow(/100%/);
    expect(() =>
      validateAllocations(
        withAlloc([
          { group: "CARNE_OVO", energyShare: 0.2, rationale: "" },
          { group: "CARNE_OVO", energyShare: 0.2, rationale: "" },
        ]),
      ),
    ).toThrow(/repetido/);
    expect(() =>
      validateAllocations(withAlloc([{ group: "CARNE_OVO", energyShare: 0, rationale: "" }])),
    ).toThrow(/Fração/);
  });
});

describe("conversões", () => {
  it("kcal → porções e densidade por 1.000 kcal", () => {
    expect(kcalToPortions(380, 190)).toBe(2);
    expect(() => kcalToPortions(10, 0)).toThrow(DomainError);
    expect(per1000Kcal(3, 2000)).toBe(1.5);
    expect(per1000Kcal(3, 0)).toBe(0);
  });
});
