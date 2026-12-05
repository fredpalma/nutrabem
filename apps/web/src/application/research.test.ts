import type { Food } from "@nutrabem/core";
import { EMPTY_STATE } from "./diary";
import { ageBand, dayRows, participantProfile } from "./research";
import type { AppState } from "./types";

const arroz: Food = {
  id: "A",
  name: "Arroz",
  source: { table: "TESTE", version: "1", code: "A" },
  nutrients: {
    energyKcal: 130,
    proteinG: 2.5,
    carbohydrateG: 28,
    totalFatG: 0.2,
    saturatedFatG: 0.1,
    fiberG: 1.6,
    sodiumMg: 1,
    sofaasKcal: 0,
  },
  allocations: [{ group: "CEREAL_RAIZ_TUBERCULO", energyShare: 1, rationale: "cereal" }],
  measures: [],
} as unknown as Food;

const state: AppState = {
  ...EMPTY_STATE,
  profile: { sex: "feminino", ageYears: 34, weightKg: 60, heightCm: 165 },
  entries: [
    {
      id: "e1",
      date: "2026-12-02",
      meal: "ALMOCO",
      foodId: "A",
      quantity: { unit: "g", amount: 200 },
      createdAt: "2026-12-02T12:00:00Z",
    },
  ],
};

describe("dados de pesquisa", () => {
  it("faixa etária", () => {
    expect(ageBand(undefined)).toBeNull();
    expect(ageBand(17)).toBe("<18");
    expect(ageBand(19)).toBe("18-19");
    expect(ageBand(34)).toBe("30-39");
    expect(ageBand(85)).toBe("80+");
  });

  it("perfil minimizado: sem peso/altura brutos", () => {
    const p = participantProfile(state);
    expect(p).toEqual({ sex: "feminino", ageBand: "30-39", bmiCategory: expect.any(String) });
    expect(JSON.stringify(p)).not.toContain("60");
  });

  it("linhas por dia, com dia do estudo, nutrientes e IQD", () => {
    const rows = dayRows(state, "2026-12-01", "2026-12-03", new Map([["A", arroz]]));
    expect(rows.map((r) => [r.date, r.studyDay, r.status])).toEqual([
      ["2026-12-01", 1, "sem_registro"],
      ["2026-12-02", 2, "ok"],
      ["2026-12-03", 3, "sem_registro"],
    ]);
    expect(rows[1]?.nutrients?.energyKcal).toBe(260);
    expect(rows[1]?.iqdTotal).toEqual(expect.any(Number));
    expect(Object.keys(rows[1]?.components ?? {})).toHaveLength(12);
  });

  it("intervalo invertido não gera linhas", () => {
    expect(dayRows(state, "2026-12-03", "2026-12-01", new Map())).toEqual([]);
  });
});
