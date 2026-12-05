import type { Food } from "@nutrabem/core";
import taco from "./taco-4ed.json";

/**
 * TACO — Tabela Brasileira de Composição de Alimentos, 4ª edição revisada e ampliada.
 * NEPA/UNICAMP, Campinas, 2011. "É permitida a reprodução parcial ou total desta obra,
 * desde que citada a fonte."
 *
 * Gerado por tools/importer a partir do texto do PDF oficial + curadoria de grupos do IQD-R
 * (tools/importer/taco/curadoria-taco.csv). Alimentos marcados "(classificação em revisão)"
 * aguardam revisão técnica.
 */
export const TACO_CITATION =
  "NEPA/UNICAMP. Tabela Brasileira de Composição de Alimentos (TACO). 4ª ed. rev. e ampl. Campinas: NEPA/UNICAMP; 2011.";

export const TACO_FOODS: readonly Food[] = taco.foods as unknown as Food[];

export const TACO_META = {
  table: taco.table,
  version: taco.version,
  sourceSha256: taco.sourceSha256,
  stats: taco.stats,
  /** Medidas caseiras de fontes externas (ex.: POF 2008-2009) mescladas na importação. */
  measureSources: (taco.measureSources ?? []) as readonly {
    label: string;
    file: string;
    sha256: string;
    foods: number;
  }[],
} as const;
