import { z } from "zod";
import type { Deps } from "./diary";
import type { AppState, Combo } from "./types";
import { API_ERRORS } from "@/i18n/api-errors";

/**
 * Prescrição do profissional: meta energética e/ou combos. Só entra no estado do
 * paciente quando ele aceita (função pura abaixo).
 */
const meal = z.enum(["CAFE_DA_MANHA", "ALMOCO", "LANCHE", "JANTAR", "CEIA"]);

export const prescriptionSchema = z
  .object({
    energyKcal: z.number().int().min(800).max(6000).optional(),
    note: z.string().trim().max(1000).optional(),
    combos: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(120),
          defaultMeal: meal.optional(),
          items: z
            .array(
              z.object({
                foodId: z.string().min(1).max(120),
                grams: z.number().positive().max(5000),
              }),
            )
            .min(1)
            .max(40),
        }),
      )
      .max(30)
      .default([]),
  })
  .refine((p) => p.energyKcal !== undefined || p.combos.length > 0, {
    message: API_ERRORS.prescriptionEmpty,
  });

export type PrescriptionPayload = z.infer<typeof prescriptionSchema>;

export interface ReceivedPrescription {
  readonly id: string;
  readonly createdAt: string;
  readonly professional: string;
  readonly payload: PrescriptionPayload;
}

export function applyPrescription(state: AppState, p: PrescriptionPayload, deps: Deps): AppState {
  const combos: Combo[] = p.combos.map((c) => ({
    id: deps.ids.next(),
    name: c.name,
    ...(c.defaultMeal ? { defaultMeal: c.defaultMeal } : {}),
    origin: "prescricao",
    items: c.items.map((i) => ({ foodId: i.foodId, quantity: { unit: "g", amount: i.grams } })),
  }));
  return {
    ...state,
    combos: [...combos, ...state.combos],
    profile:
      p.energyKcal !== undefined
        ? { ...state.profile, manualEnergyKcal: p.energyKcal }
        : state.profile,
  };
}
