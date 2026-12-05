import { z } from "zod";
import type { AppState } from "./types";

/**
 * Validação estrutural do estado do app, usada no servidor antes de cifrar/gravar e no
 * cliente ao receber dados. Limites evitam abuso de armazenamento; não há cálculo aqui.
 */
const id = z.string().min(1).max(120);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isoDateTime = z.string().min(10).max(40);
const nonNeg = z.number().finite().nonnegative();
const meal = z.enum(["CAFE_DA_MANHA", "ALMOCO", "LANCHE", "JANTAR", "CEIA"]);

const quantity = z.discriminatedUnion("unit", [
  z.object({ unit: z.literal("g"), amount: nonNeg }),
  z.object({ unit: z.literal("ml"), amount: nonNeg }),
  z.object({ unit: z.literal("measure"), measureId: id, amount: nonNeg }),
]);

const entry = z.object({
  id,
  date: isoDate,
  meal,
  foodId: id,
  quantity,
  createdAt: isoDateTime,
  fromComboId: id.optional(),
});

const combo = z.object({
  id,
  name: z.string().min(1).max(120),
  defaultMeal: meal.optional(),
  origin: z.enum(["usuario", "prescricao"]),
  items: z.array(z.object({ foodId: id, quantity })).max(100),
});

const profile = z.object({
  weightKg: nonNeg.max(700).optional(),
  heightCm: nonNeg.max(300).optional(),
  ageYears: nonNeg.max(130).optional(),
  sex: z.enum(["feminino", "masculino"]).optional(),
  activity: z.enum(["sedentario", "leve", "moderado", "intenso", "muito_intenso"]).optional(),
  manualEnergyKcal: nonNeg.max(20000).optional(),
});

const recipe = z.object({
  id,
  name: z.string().min(1).max(120),
  ingredients: z.array(z.object({ foodId: id, grams: nonNeg })).max(200),
  yieldGrams: nonNeg.optional(),
  portionGrams: nonNeg.optional(),
});

export const appStateSchema = z.object({
  schemaVersion: z.literal(1),
  entries: z.array(entry).max(100_000),
  combos: z.array(combo).max(1_000),
  profile,
  usage: z.record(id, z.object({ count: nonNeg, lastUsedAt: isoDateTime })),
  weights: z.array(z.object({ date: isoDate, weightKg: nonNeg.max(700) })).max(20_000),
  hydrationMlByDate: z.record(isoDate, nonNeg.max(50_000)),
  recipes: z.array(recipe).max(1_000),
});

/** Tamanho máximo aceito do JSON do estado (bytes). */
export const MAX_STATE_BYTES = 5 * 1024 * 1024;

export function parseAppState(value: unknown): AppState | null {
  const r = appStateSchema.safeParse(value);
  return r.success ? (r.data as AppState) : null;
}
