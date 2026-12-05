import { describe, expect, it } from "vitest";
import { item, syntheticFood } from "../test/fixtures";
import { computeIqd } from "./engine";
import { IQD_R_2011 } from "./parameters";
import { computeIqdForPeriod } from "./period";

describe("computeIqdForPeriod", () => {
  const fruta = syntheticFood("fruta", 70, "FRUTA_INTEIRA");
  const resto = syntheticFood("resto", 930, null);
  const resto2 = syntheticFood("resto2", 1000, null);

  it("agrega dias (razão das médias) e calcula média dos escores diários", () => {
    const days = [
      { date: "2026-12-01", items: [item(fruta), item(resto)] }, // frutas = 1,0/1000 → 5+5(integral)
      { date: "2026-12-02", items: [item(resto2)] }, // sem frutas
      { date: "2026-12-03", items: [] }, // vazio: ignorado
    ];
    const r = computeIqdForPeriod(days, IQD_R_2011);
    expect(r.daysInPeriod).toBe(3);
    expect(r.daysWithIntake).toBe(2);
    expect(r.daily).toHaveLength(3);
    expect(r.daily[2]?.result.status).toBe("sem_energia");

    const pooledDirect = computeIqd([item(fruta), item(resto), item(resto2)], IQD_R_2011);
    expect(r.pooled).toStrictEqual(pooledDirect);
    if (r.pooled.status !== "ok") throw new Error();
    // 1 porção em 2.000 kcal = 0,5/1000 → frutas totais 2,5; integrais 5
    expect(r.pooled.components.find((c) => c.id === "FRUTAS_TOTAIS")?.score).toBeCloseTo(2.5, 10);

    const d1 = r.daily[0]?.result;
    const d2 = r.daily[1]?.result;
    if (d1?.status !== "ok" || d2?.status !== "ok") throw new Error();
    expect(r.meanOfDailyScores).toBeCloseTo((d1.totalScore + d2.totalScore) / 2, 10);
  });

  it("período sem consumo", () => {
    const r = computeIqdForPeriod([{ date: "2026-12-01", items: [] }], IQD_R_2011);
    expect(r.pooled.status).toBe("sem_energia");
    expect(r.meanOfDailyScores).toBeNull();
  });
});
