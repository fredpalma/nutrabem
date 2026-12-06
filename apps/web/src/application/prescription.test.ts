import { EMPTY_STATE } from "./diary";
import { applyPrescription, prescriptionSchema } from "./prescription";

const deps = {
  clock: { now: () => new Date("2026-12-05T12:00:00Z") },
  ids: { next: () => "novo" },
};

describe("prescrição", () => {
  it("exige meta ou combo", () => {
    expect(prescriptionSchema.safeParse({}).success).toBe(false);
    expect(prescriptionSchema.safeParse({ energyKcal: 1800 }).success).toBe(true);
  });

  it("rejeita meta fora da faixa e combo vazio", () => {
    expect(prescriptionSchema.safeParse({ energyKcal: 300 }).success).toBe(false);
    expect(prescriptionSchema.safeParse({ combos: [{ name: "x", items: [] }] }).success).toBe(
      false,
    );
  });

  it("aplica combos como prescrição e define a meta manual", () => {
    const p = prescriptionSchema.parse({
      energyKcal: 1900,
      combos: [
        { name: "Café", defaultMeal: "CAFE_DA_MANHA", items: [{ foodId: "TACO:1", grams: 50 }] },
      ],
    });
    const s = applyPrescription({ ...EMPTY_STATE, profile: { weightKg: 70 } }, p, deps);
    expect(s.profile).toEqual({ weightKg: 70, manualEnergyKcal: 1900 });
    expect(s.combos[0]).toEqual({
      id: "novo",
      name: "Café",
      defaultMeal: "CAFE_DA_MANHA",
      origin: "prescricao",
      items: [{ foodId: "TACO:1", quantity: { unit: "g", amount: 50 } }],
    });
  });

  it("só combos: não mexe na meta", () => {
    const p = prescriptionSchema.parse({
      combos: [{ name: "x", items: [{ foodId: "a", grams: 1 }] }],
    });
    expect(applyPrescription(EMPTY_STATE, p, deps).profile).toEqual({});
  });
});
