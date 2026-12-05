import { describe, expect, it } from "vitest";
import { DEMO_COMBOS } from "@/data/demo-combos";
import { DEMO_FOODS, DEMO_FOODS_BY_ID } from "@/test/fixture-foods";
import {
  addEntry,
  applyCombo,
  duplicate,
  EMPTY_STATE,
  entriesFor,
  iqdForDate,
  normalize,
  removeEntry,
  saveMealAsCombo,
  searchFoods,
  shiftDate,
  todayLocal,
  updateEntryQuantity,
} from "./diary";
import type { Deps } from "./diary";

function fakeDeps(): Deps {
  let n = 0;
  return {
    clock: { now: () => new Date("2026-12-05T12:00:00Z") },
    ids: { next: () => `id-${++n}` },
  };
}

const D = "2026-12-05";

describe("casos de uso do diário", () => {
  it("adiciona, edita e remove itens sem mutar o estado anterior", () => {
    const deps = fakeDeps();
    const s1 = addEntry(
      EMPTY_STATE,
      { date: D, meal: "ALMOCO", foodId: "arroz-branco", quantity: { unit: "g", amount: 100 } },
      deps,
    );
    expect(EMPTY_STATE.entries).toHaveLength(0);
    expect(s1.entries).toHaveLength(1);
    expect(s1.usage["arroz-branco"]?.count).toBe(1);
    const s2 = updateEntryQuantity(s1, "id-1", { unit: "g", amount: 150 });
    expect(s2.entries[0]?.quantity).toEqual({ unit: "g", amount: 150 });
    expect(removeEntry(s2, "id-1").entries).toHaveLength(0);
  });

  it("aplica combo com itens editados e registra a origem", () => {
    const combo = DEMO_COMBOS[0];
    if (!combo) throw new Error();
    const items = combo.items.map((i) => ({ ...i }));
    const s = applyCombo(EMPTY_STATE, combo, { date: D, meal: "CAFE_DA_MANHA" }, items, fakeDeps());
    expect(entriesFor(s, D, "CAFE_DA_MANHA")).toHaveLength(combo.items.length);
    expect(s.entries.every((e) => e.fromComboId === combo.id)).toBe(true);
  });

  it("salva refeição como combo e duplica para outro dia", () => {
    const deps = fakeDeps();
    let s = addEntry(
      EMPTY_STATE,
      { date: D, meal: "JANTAR", foodId: "ovo-cozido", quantity: { unit: "g", amount: 50 } },
      deps,
    );
    s = saveMealAsCombo(s, { date: D, meal: "JANTAR" }, "  ", deps);
    expect(s.combos[0]?.name).toBe("Meu combo");
    expect(saveMealAsCombo(s, { date: D, meal: "CEIA" }, "x", deps)).toBe(s);
    const next = shiftDate(D, 1);
    s = duplicate(s, { date: D }, next, deps);
    expect(entriesFor(s, next, "JANTAR")).toHaveLength(1);
  });

  it("calcula o IQD do dia usando o motor do core", () => {
    const deps = fakeDeps();
    const s = addEntry(
      EMPTY_STATE,
      { date: D, meal: "ALMOCO", foodId: "feijao-carioca", quantity: { unit: "g", amount: 100 } },
      deps,
    );
    const r = iqdForDate(s, D, DEMO_FOODS_BY_ID);
    expect(r.status).toBe("ok");
    expect(iqdForDate(s, shiftDate(D, 1), DEMO_FOODS_BY_ID).status).toBe("sem_energia");
  });
});

describe("busca", () => {
  it("ignora acentos e caixa", () => {
    expect(normalize("Pão FRANCÊS")).toBe("pao frances");
    expect(searchFoods(DEMO_FOODS, "pao", {}).map((f) => f.id)).toContain("pao-frances");
    expect(searchFoods(DEMO_FOODS, "feijao carioca", {}).map((f) => f.id)).toEqual([
      "feijao-carioca",
    ]);
  });

  it("sem texto, lista recentes/frequentes em ordem determinística", () => {
    const usage = {
      banana: { count: 1, lastUsedAt: "2026-12-04T10:00:00Z" },
      cafe: { count: 5, lastUsedAt: "2026-12-01T10:00:00Z" },
    };
    expect(searchFoods(DEMO_FOODS, "", usage).map((f) => f.id)).toEqual(["cafe", "banana"]);
  });
});

describe("datas", () => {
  it("desloca datas atravessando meses", () => {
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(todayLocal(new Date(2026, 0, 9))).toBe("2026-01-09");
  });
});

describe("base TACO e combos de exemplo", () => {
  it("todas as alocações são válidas e os combos referenciam alimentos da TACO", async () => {
    const { validateAllocations } = await import("@nutrabem/core");
    const { TACO_FOODS } = await import("@/data/taco");
    const ids = new Set(TACO_FOODS.map((f) => f.id));
    for (const f of TACO_FOODS) expect(() => validateAllocations(f)).not.toThrow();
    for (const c of DEMO_COMBOS) for (const i of c.items) expect(ids.has(i.foodId)).toBe(true);
  });

  it("confere valores de referência da TACO 4ª ed. (extração do PDF)", async () => {
    const { TACO_FOODS, TACO_META } = await import("@/data/taco");
    const byId = new Map(TACO_FOODS.map((f) => [f.id, f]));
    const pao = byId.get("TACO:53");
    expect(pao?.name).toBe("Pão, trigo, francês");
    expect(pao?.nutrients).toMatchObject({ energyKcal: 300, sodiumMg: 648, saturatedFatG: 1 });
    expect(byId.get("TACO:561")?.nutrients).toMatchObject({ energyKcal: 76, sodiumMg: 2 });
    expect(byId.get("TACO:1")?.allocations[0]?.group).toBe("CEREAL_INTEGRAL");
    expect(byId.get("TACO:261")?.nutrients.sofaasKcal).toBe(726);
    expect(TACO_META.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(TACO_FOODS.length).toBeGreaterThan(580);
  });

  it("traz medidas caseiras da POF 2008-2009 com origem e ids estáveis", async () => {
    const { TACO_FOODS, TACO_META } = await import("@/data/taco");
    const byId = new Map(TACO_FOODS.map((f) => [f.id, f]));
    const arroz = byId.get("TACO:3"); // Arroz, tipo 1, cozido ↔ POF 6300101 "ARROZ (POLIDO, PARBOILIZADO)"
    expect(arroz?.measures).toContainEqual({
      id: "pof-colher-de-arroz-servir",
      label: "Colher de arroz/servir",
      grams: 45,
      source: "POF 2008-2009",
    });
    for (const f of TACO_FOODS) {
      expect(new Set(f.measures.map((m) => m.id)).size).toBe(f.measures.length);
      for (const m of f.measures) expect(m.grams).toBeGreaterThan(0);
    }
    expect(TACO_META.measureSources[0]?.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("registra referência, versão e checksum de todas as fontes de dados", async () => {
    const { DATA_SOURCES } = await import("@/data/fontes");
    expect(DATA_SOURCES.map((s) => s.id)).toEqual(["TACO", "POF-2008-2009-MEDIDAS"]);
    for (const s of DATA_SOURCES) {
      expect(s.citation.length).toBeGreaterThan(40);
      expect(s.version).not.toBe("");
      for (const f of s.files) expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(DATA_SOURCES[1]?.files).toHaveLength(2);
  });
});
