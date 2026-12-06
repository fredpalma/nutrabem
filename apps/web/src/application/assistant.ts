import { z } from "zod";
import type { Food } from "@nutrabem/core";
import { searchFoods } from "./diary";
import type { MealType } from "./types";

/**
 * Assistente opcional: a IA só transforma texto livre em uma lista de itens
 * ("2 colheres de arroz no almoço"). Tudo o que vem depois é determinístico e revisado
 * pela pessoa: a busca do alimento na TACO, a conversão para gramas e, claro, porções e IQD.
 */
export const extractedSchema = z.object({
  items: z
    .array(
      z.object({
        descricao: z.string().describe("Nome do alimento como a pessoa escreveu, sem quantidade"),
        quantidade: z.number().nullable().describe("Número informado; null se não houver"),
        unidade: z
          .enum([
            "g",
            "ml",
            "unidade",
            "colher",
            "xicara",
            "copo",
            "fatia",
            "concha",
            "porcao",
            "outro",
          ])
          .nullable()
          .describe("Unidade informada; null se não houver"),
        refeicao: z
          .enum(["CAFE_DA_MANHA", "ALMOCO", "LANCHE", "JANTAR", "CEIA"])
          .nullable()
          .describe("Refeição citada; null se não houver"),
      }),
    )
    .max(30),
});
export type Extracted = z.infer<typeof extractedSchema>;
export type ExtractedItem = Extracted["items"][number];

export interface Suggestion {
  readonly descricao: string;
  readonly quantidadeTexto: string | null;
  readonly refeicao: MealType | null;
  /** Até 3 alimentos da base, por ordem da busca determinística. */
  readonly candidatos: readonly { readonly id: string; readonly name: string }[];
  /** Gramas sugeridas só quando a pessoa informou g ou ml; senão ela escolhe. */
  readonly gramas: number | null;
}

export function toSuggestions(extracted: Extracted, foods: readonly Food[]): Suggestion[] {
  return extracted.items.map((it) => {
    const candidatos = searchFoods(foods, it.descricao, {}, 3).map((f) => ({
      id: f.id,
      name: f.name,
    }));
    const grams =
      it.quantidade !== null &&
      it.quantidade > 0 &&
      it.quantidade <= 5000 &&
      (it.unidade === "g" || it.unidade === "ml")
        ? it.quantidade
        : null;
    return {
      descricao: it.descricao.slice(0, 120),
      quantidadeTexto:
        it.quantidade !== null ? `${it.quantidade} ${it.unidade ?? ""}`.trim() : null,
      refeicao: it.refeicao,
      candidatos,
      gramas: grams,
    };
  });
}
