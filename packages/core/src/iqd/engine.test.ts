import { describe, expect, it } from "vitest";
import { DomainError } from "../shared/errors";
import { item, syntheticFood } from "../test/fixtures";
import {
  computeIqd,
  IQD_ENGINE_VERSION,
  scoreAdequacy,
  scoreModeration,
  validateParameters,
} from "./engine";
import { IQD_R_2011 } from "./parameters";
import type {
  AdequacyComponentParams,
  IqdComponentId,
  IqdParameters,
  ModerationComponentParams,
} from "./parameters";
import type { IqdResult } from "./engine";

const comp = <K extends "adequacao" | "moderacao">(id: IqdComponentId) =>
  IQD_R_2011.components.find((c) => c.id === id) as K extends "adequacao"
    ? AdequacyComponentParams
    : ModerationComponentParams;

function scoreOf(r: IqdResult, id: IqdComponentId): number {
  if (r.status !== "ok") throw new Error("esperado status ok");
  const c = r.components.find((x) => x.id === id);
  if (!c) throw new Error(`componente ${id} ausente`);
  return c.score;
}

describe("parâmetros IQD-R 2011", () => {
  it("somam 100 pontos e têm 12 componentes", () => {
    expect(IQD_R_2011.components).toHaveLength(12);
    expect(() => validateParameters(IQD_R_2011)).not.toThrow();
  });

  it("rejeita parâmetros cuja soma não é 100", () => {
    const bad: IqdParameters = { ...IQD_R_2011, components: IQD_R_2011.components.slice(1) };
    expect(() => validateParameters(bad)).toThrow(DomainError);
  });

  it("rejeita limites de moderação fora de ordem e alvo ≤ 0", () => {
    const sat = comp<"moderacao">("GORDURA_SATURADA");
    const swapped: IqdParameters = {
      ...IQD_R_2011,
      components: IQD_R_2011.components.map((c) =>
        c.id === "GORDURA_SATURADA" ? { ...sat, best: sat.worst, worst: sat.best } : c,
      ),
    };
    expect(() => validateParameters(swapped)).toThrow(/fora de ordem/);
    const fr = comp<"adequacao">("FRUTAS_TOTAIS");
    const zero: IqdParameters = {
      ...IQD_R_2011,
      components: IQD_R_2011.components.map((c) =>
        c.id === "FRUTAS_TOTAIS" ? { ...fr, targetPer1000Kcal: { value: 0, source: "x" } } : c,
      ),
    };
    expect(() => validateParameters(zero)).toThrow(/Alvo inválido/);
  });
});

describe("pontuação de adequação (proporcional)", () => {
  const frutas = comp<"adequacao">("FRUTAS_TOTAIS");
  it.each([
    [0, 0],
    [-1, 0],
    [0.5, 2.5],
    [1.0, 5],
    [3.0, 5],
  ])("densidade %d porções/1000kcal → %d pontos", (obs, expected) => {
    expect(scoreAdequacy(obs, frutas)).toBeCloseTo(expected, 12);
  });
});

describe("pontuação de moderação (linear por trechos)", () => {
  const sat = comp<"moderacao">("GORDURA_SATURADA");
  const sodio = comp<"moderacao">("SODIO");
  const gordAA = comp<"moderacao">("GORD_AA");

  it.each([
    [5, 10],
    [7, 10],
    [8.5, 9],
    [10, 8],
    [12.5, 4],
    [15, 0],
    [20, 0],
  ])("gordura saturada %d%%VET → %d", (obs, expected) => {
    expect(scoreModeration(obs, sat)).toBeCloseTo(expected, 12);
  });

  it.each([
    [0.7, 10],
    [0.85, 9],
    [1.0, 8],
    [1.5, 4],
    [2.0, 0],
  ])("sódio %d g/1000kcal → %d", (obs, expected) => {
    expect(scoreModeration(obs, sodio)).toBeCloseTo(expected, 12);
  });

  it.each([
    [10, 20],
    [22.5, 10],
    [35, 0],
    [50, 0],
  ])("Gord_AA %d%%VET → %d (sem ponto intermediário)", (obs, expected) => {
    expect(scoreModeration(obs, gordAA)).toBeCloseTo(expected, 12);
  });
});

describe("computeIqd", () => {
  it("retorna 'sem_energia' quando não há consumo", () => {
    const r = computeIqd([], IQD_R_2011);
    expect(r.status).toBe("sem_energia");
    expect(r.engineVersion).toBe(IQD_ENGINE_VERSION);
    expect(r.parametersVersion).toBe("2011.1");
  });

  it("dieta sintética de 2.000 kcal que atinge todos os critérios → 100 pontos", () => {
    // E = 2 (×1.000 kcal). Porções-alvo × 2 × kcal/porção:
    const foods = [
      syntheticFood("fruta", 140, "FRUTA_INTEIRA"), // 2 porções → 1,0/1000
      syntheticFood("vde", 30, "HORTALICA_VERDE_ESCURA_ALARANJADA"), // 2 porções → 1,0/1000
      syntheticFood("integral", 600, "CEREAL_INTEGRAL"), // 4 porções → 2,0/1000
      syntheticFood("leite", 360, "LEITE_DERIVADOS"), // 3 porções → 1,5/1000
      syntheticFood("carne", 380, "CARNE_OVO"), // 2 porções → 1,0/1000
      syntheticFood("oleo", 73, "OLEO_OLEAGINOSA"), // 1 porção → 0,5/1000
      syntheticFood("outro", 417, null), // completa 2.000 kcal
    ];
    const r = computeIqd(
      foods.map((f) => item(f)),
      IQD_R_2011,
    );
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(r.totalKcal).toBe(2000);
    expect(r.totalScore).toBeCloseTo(100, 10);
    expect(r.maxScore).toBe(100);
    const outro = r.items.find((t) => t.foodId === "outro");
    expect(outro?.unallocatedKcal).toBe(417);
    expect(outro?.groups).toHaveLength(0);
  });

  it("calcula componentes de moderação a partir dos nutrientes", () => {
    // 1.000 kcal; 100/9 g de gordura saturada = 10%VET; 1.000 mg de sódio; 100 kcal Gord_AA.
    const food = syntheticFood("misto", 1000, null, {
      saturatedFatG: 100 / 9,
      sodiumMg: 1000,
      sofaasKcal: 100,
    });
    const r = computeIqd([item(food)], IQD_R_2011);
    expect(scoreOf(r, "GORDURA_SATURADA")).toBeCloseTo(8, 10);
    expect(scoreOf(r, "SODIO")).toBeCloseTo(8, 10);
    expect(scoreOf(r, "GORD_AA")).toBeCloseTo(20, 10);
    expect(scoreOf(r, "FRUTAS_TOTAIS")).toBe(0);
  });

  it("separa frutas inteiras de sucos (sucos contam só em frutas totais)", () => {
    const suco = syntheticFood("suco", 70, "SUCO_FRUTA_NATURAL");
    const resto = syntheticFood("resto", 930, null);
    const r = computeIqd([item(suco), item(resto)], IQD_R_2011);
    expect(scoreOf(r, "FRUTAS_TOTAIS")).toBeCloseTo(5, 10);
    expect(scoreOf(r, "FRUTAS_INTEGRAIS")).toBe(0);
  });

  describe("regra das leguminosas", () => {
    // 1.000 kcal: carne 95 kcal (0,5 porção) + leguminosa 110 kcal (2 porções de 55 kcal).
    const carne = syntheticFood("carne", 95, "CARNE_OVO");
    const feijao = syntheticFood("feijao", 110, "LEGUMINOSA");
    const resto = syntheticFood("resto", 795, null);
    const items = [item(carne), item(feijao), item(resto)];

    it("completa carnes até o máximo e envia o excedente aos vegetais", () => {
      const r = computeIqd(items, IQD_R_2011);
      if (r.status !== "ok") throw new Error();
      expect(r.legumeReallocation.usedForMeatKcal).toBeCloseTo(95, 10);
      expect(r.legumeReallocation.excessKcal).toBeCloseTo(15, 10);
      const vegPortions = 15 / 55;
      expect(r.legumeReallocation.excessAsVegetablePortions).toBeCloseTo(vegPortions, 12);
      expect(scoreOf(r, "CARNES_OVOS_LEGUMINOSAS")).toBeCloseTo(10, 10);
      expect(scoreOf(r, "VEGETAIS_VERDE_ESCUROS_ALARANJADOS_LEGUMINOSAS")).toBeCloseTo(
        5 * (vegPortions / 0.5),
        10,
      );
      expect(scoreOf(r, "VEGETAIS_TOTAIS")).toBeCloseTo(5 * vegPortions, 10);
    });

    it("quando desativada, toda leguminosa conta em carnes", () => {
      const params: IqdParameters = {
        ...IQD_R_2011,
        legumeRule: { ...IQD_R_2011.legumeRule, enabled: false },
      };
      const r = computeIqd(items, params);
      if (r.status !== "ok") throw new Error();
      expect(r.legumeReallocation.excessAsVegetablePortions).toBe(0);
      expect(scoreOf(r, "VEGETAIS_TOTAIS")).toBe(0);
      expect(scoreOf(r, "CARNES_OVOS_LEGUMINOSAS")).toBe(10);
    });

    it("sem carne suficiente, nenhuma leguminosa vai para vegetais", () => {
      const r = computeIqd([item(feijao), item(syntheticFood("r", 890, null))], IQD_R_2011);
      if (r.status !== "ok") throw new Error();
      expect(r.legumeReallocation.excessKcal).toBe(0);
      expect(scoreOf(r, "CARNES_OVOS_LEGUMINOSAS")).toBeCloseTo(10 * (110 / 190), 10);
    });
  });

  it("é determinístico e independente da ordem dos itens", () => {
    const foods = [
      syntheticFood("a", 250, "CEREAL_RAIZ_TUBERCULO", { sodiumMg: 400, saturatedFatG: 3 }),
      syntheticFood("b", 120, "LEITE_DERIVADOS", { saturatedFatG: 2 }),
      syntheticFood("c", 55, "LEGUMINOSA"),
      syntheticFood("d", 300, null, { sofaasKcal: 300 }),
    ].map((f) => item(f));
    const r1 = computeIqd(foods, IQD_R_2011);
    const r2 = computeIqd(foods, IQD_R_2011);
    const r3 = computeIqd([...foods].reverse(), IQD_R_2011);
    expect(r2).toStrictEqual(r1);
    if (r1.status !== "ok" || r3.status !== "ok") throw new Error();
    expect(r3.totalScore).toBeCloseTo(r1.totalScore, 12);
  });

  it("registra a justificativa de agrupamento de cada item (transparência)", () => {
    const r = computeIqd([item(syntheticFood("x", 150, "CEREAL_INTEGRAL"))], IQD_R_2011);
    const g = r.items[0]?.groups[0];
    expect(g).toMatchObject({ group: "CEREAL_INTEGRAL", kcal: 150, portions: 1 });
    expect(g?.rationale).toContain("CEREAL_INTEGRAL");
  });

  it("falha se um componente de adequação não for reconhecido", () => {
    const fr = comp<"adequacao">("FRUTAS_TOTAIS");
    const params: IqdParameters = {
      ...IQD_R_2011,
      components: IQD_R_2011.components.map((c) =>
        c.id === "FRUTAS_TOTAIS" ? { ...fr, id: "SODIO" } : c,
      ),
    };
    expect(() => computeIqd([item(syntheticFood("x", 100, null))], params)).toThrow(/desconhecido/);
  });
});
