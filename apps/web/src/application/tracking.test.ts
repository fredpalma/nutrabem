import { describe, expect, it } from "vitest";
import { DEMO_FOODS, DEMO_FOODS_BY_ID } from "@/test/fixture-foods";
import { buildCatalog } from "./catalog";
import { addEntry, applyCombo, EMPTY_STATE } from "./diary";
import type { Deps } from "./diary";
import { csvCell, diaryCsv, iqdDailyCsv, reportJson, toCsv } from "./reports";
import {
  addWater,
  comboUsage,
  datesIn,
  deleteCombo,
  deleteRecipe,
  iqdForPeriod,
  lastNDays,
  recordWeight,
  removeWeight,
  renameCombo,
  saveRecipe,
  setComboMeal,
  updateComboItems,
} from "./tracking";
import type { Combo } from "./types";

function fakeDeps(): Deps {
  let n = 0;
  return {
    clock: { now: () => new Date("2026-12-05T12:00:00Z") },
    ids: { next: () => `id-${++n}` },
  };
}

describe("peso e hidratação", () => {
  it("registra, substitui no mesmo dia, ordena e remove peso; ignora inválidos", () => {
    let s = recordWeight(EMPTY_STATE, "2026-12-03", 70);
    s = recordWeight(s, "2026-12-01", 71);
    s = recordWeight(s, "2026-12-03", 69.5);
    expect(s.weights).toEqual([
      { date: "2026-12-01", weightKg: 71 },
      { date: "2026-12-03", weightKg: 69.5 },
    ]);
    expect(recordWeight(s, "2026-12-04", Number.NaN)).toBe(s);
    expect(recordWeight(s, "2026-12-04", 0)).toBe(s);
    expect(removeWeight(s, "2026-12-01").weights).toHaveLength(1);
  });
  it("soma água sem ficar negativa", () => {
    let s = addWater(EMPTY_STATE, "2026-12-05", 250);
    s = addWater(s, "2026-12-05", 250);
    expect(s.hydrationMlByDate["2026-12-05"]).toBe(500);
    expect(addWater(s, "2026-12-05", -1000).hydrationMlByDate["2026-12-05"]).toBe(0);
  });
});

describe("períodos", () => {
  it("gera intervalos inclusivos", () => {
    const p = lastNDays("2026-12-05", 7);
    expect(p).toEqual({ start: "2026-11-29", end: "2026-12-05" });
    expect(datesIn(p)).toHaveLength(7);
  });
  it("calcula IQD do período a partir do diário", () => {
    const deps = fakeDeps();
    let s = addEntry(
      EMPTY_STATE,
      {
        date: "2026-12-04",
        meal: "ALMOCO",
        foodId: "arroz-branco",
        quantity: { unit: "g", amount: 150 },
      },
      deps,
    );
    s = addEntry(
      s,
      {
        date: "2026-12-05",
        meal: "ALMOCO",
        foodId: "feijao-carioca",
        quantity: { unit: "g", amount: 100 },
      },
      deps,
    );
    const r = iqdForPeriod(s, lastNDays("2026-12-05", 7), DEMO_FOODS_BY_ID);
    expect(r.daysWithIntake).toBe(2);
    expect(r.pooled.status).toBe("ok");
  });
});

describe("combos", () => {
  const combo: Combo = {
    id: "c1",
    name: "A",
    origin: "usuario",
    items: [{ foodId: "banana", quantity: { unit: "g", amount: 50 } }],
  };
  const base = { ...EMPTY_STATE, combos: [combo] };

  it("renomeia (ignora vazio), troca refeição, edita itens e exclui", () => {
    expect(renameCombo(base, "c1", "  B ").combos[0]?.name).toBe("B");
    expect(renameCombo(base, "c1", "  ")).toBe(base);
    const withMeal = setComboMeal(base, "c1", "JANTAR");
    expect(withMeal.combos[0]?.defaultMeal).toBe("JANTAR");
    expect(setComboMeal(withMeal, "c1", undefined).combos[0]).not.toHaveProperty("defaultMeal");
    expect(updateComboItems(base, "c1", []).combos[0]?.items).toEqual([]);
    expect(deleteCombo(base, "c1").combos).toEqual([]);
  });

  it("conta usos por refeição aplicada (não por item)", () => {
    const deps = fakeDeps();
    let s = applyCombo(
      base,
      combo,
      { date: "2026-12-05", meal: "LANCHE" },
      [...combo.items, ...combo.items],
      deps,
    );
    s = applyCombo(s, combo, { date: "2026-12-06", meal: "LANCHE" }, combo.items, deps);
    expect(comboUsage(s)).toEqual({ c1: 2 });
  });
});

describe("receitas e catálogo", () => {
  it("salva receita válida, a torna buscável no catálogo e exclui", () => {
    const deps = fakeDeps();
    expect(
      saveRecipe(
        EMPTY_STATE,
        { name: " ", ingredients: [{ foodId: "arroz-branco", grams: 100 }] },
        deps,
      ),
    ).toBe(EMPTY_STATE);
    const s = saveRecipe(
      EMPTY_STATE,
      {
        name: "Baião",
        ingredients: [
          { foodId: "arroz-branco", grams: 200 },
          { foodId: "feijao-carioca", grams: 200 },
          { foodId: "x", grams: 0 },
        ],
        portionGrams: 150,
      },
      deps,
    );
    expect(s.recipes[0]?.ingredients).toHaveLength(2);
    const catalog = buildCatalog(DEMO_FOODS, s.recipes);
    const food = catalog.byId.get(s.recipes[0]?.id ?? "");
    expect(food?.name).toBe("Baião (receita)");
    expect(food?.measures[0]?.grams).toBe(150);
    expect(food?.allocations.map((a) => a.group).sort()).toEqual([
      "CEREAL_RAIZ_TUBERCULO",
      "LEGUMINOSA",
    ]);
    // edição mantém o id
    const edited = saveRecipe(s, { ...s.recipes[0]!, name: "Baião 2" }, deps);
    expect(edited.recipes).toHaveLength(1);
    expect(deleteRecipe(edited, s.recipes[0]!.id).recipes).toEqual([]);
  });

  it("ignora receitas cujos ingredientes não existem na base", () => {
    const c = buildCatalog(DEMO_FOODS, [
      { id: "r", name: "R", ingredients: [{ foodId: "nao-existe", grams: 10 }] },
    ]);
    expect(c.foods).toHaveLength(DEMO_FOODS.length);
  });
});

describe("relatórios", () => {
  it("CSV escapa separadores/aspas e neutraliza fórmulas", () => {
    expect(csvCell('a;"b"')).toBe('"a;""b"""');
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell(1.5)).toBe("1,5");
    expect(csvCell(2)).toBe("2");
    expect(csvCell(-3)).toBe("-3");
    expect(csvCell(null)).toBe("");
    expect(toCsv([["a", "b"]])).toBe("\uFEFFa;b\r\n");
  });

  it("gera CSV do diário, CSV de IQD diário e JSON sem identificação", () => {
    const deps = fakeDeps();
    const s = addEntry(
      EMPTY_STATE,
      {
        date: "2026-12-05",
        meal: "CAFE_DA_MANHA",
        foodId: "banana",
        quantity: { unit: "g", amount: 100 },
      },
      deps,
    );
    const period = lastNDays("2026-12-05", 2);
    const csv = diaryCsv(s, period, DEMO_FOODS_BY_ID);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain("2026-12-05;Café da manhã;Banana prata;ILUSTRATIVO");
    expect(lines[1]).toContain("FRUTA_INTEIRA:1");

    const r = iqdForPeriod(s, period, DEMO_FOODS_BY_ID);
    const iqdLines = iqdDailyCsv(r).trim().split("\r\n");
    expect(iqdLines[0]).toContain("FRUTAS_TOTAIS");
    expect(iqdLines[1]).toMatch(/^2026-12-04;sem_registro/);
    expect(iqdLines[2]).toMatch(/^2026-12-05;ok/);

    const json = reportJson(r, period, new Date("2026-12-05T13:00:00Z"));
    expect(json.format).toBe("nutrabem-relatorio@1");
    expect(json.daily).toHaveLength(2);
    expect(json.parameters).toEqual({ id: "IQD-R", version: "2011.1" });
    expect(JSON.stringify(json)).not.toMatch(/email|nome/i);
    expect(json.dataSources).toEqual([]);
    const withSources = reportJson(r, period, new Date(), [{ id: "TACO" }]);
    expect(withSources.dataSources).toEqual([{ id: "TACO" }]);
  });

  it("IQD diário em CSV sem nenhum dia com registro", () => {
    const r = iqdForPeriod(EMPTY_STATE, lastNDays("2026-12-05", 1), DEMO_FOODS_BY_ID);
    expect(iqdDailyCsv(r).trim().split("\r\n")).toEqual([
      "data;status;energia_kcal;iqd_total",
      "2026-12-05;sem_registro;;",
    ]);
    expect(reportJson(r, lastNDays("2026-12-05", 1), new Date()).pooled).toEqual({
      status: "sem_energia",
    });
  });
});
