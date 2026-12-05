import type { FoodGroup } from "../nutrition/types";

/**
 * Parâmetros do IQD-R, versionados e com fonte citada em cada valor.
 * Mudanças de parâmetro exigem nova `version` para manter a reprodutibilidade
 * de escores já calculados (cada resultado registra a versão usada).
 */

export type IqdComponentId =
  | "FRUTAS_TOTAIS"
  | "FRUTAS_INTEGRAIS"
  | "VEGETAIS_TOTAIS"
  | "VEGETAIS_VERDE_ESCUROS_ALARANJADOS_LEGUMINOSAS"
  | "CEREAIS_TOTAIS"
  | "CEREAIS_INTEGRAIS"
  | "LEITE_DERIVADOS"
  | "CARNES_OVOS_LEGUMINOSAS"
  | "OLEOS"
  | "GORDURA_SATURADA"
  | "SODIO"
  | "GORD_AA";

export interface SourcedValue<T> {
  readonly value: T;
  /** Referência bibliográfica curta. */
  readonly source: string;
  /** Observação sobre incerteza/decisão, quando houver. */
  readonly note?: string;
}

/** Componente de adequação: pontuação proporcional até o alvo (porções/1.000 kcal). */
export interface AdequacyComponentParams {
  readonly kind: "adequacao";
  readonly id: IqdComponentId;
  readonly label: string;
  readonly maxScore: number;
  readonly targetPer1000Kcal: SourcedValue<number>;
}

/**
 * Componente de moderação: pontuação máxima até `best`, mínima (0) a partir de
 * `worst`, com ponto intermediário opcional (`intermediate`) e interpolação linear.
 */
export interface ModerationComponentParams {
  readonly kind: "moderacao";
  readonly id: IqdComponentId;
  readonly label: string;
  readonly metric: ModerationMetric;
  readonly maxScore: number;
  readonly best: SourcedValue<number>;
  readonly worst: SourcedValue<number>;
  readonly intermediate?: { readonly at: SourcedValue<number>; readonly score: number };
}

export type ModerationMetric =
  "SATURATED_FAT_PCT_ENERGY" | "SODIUM_G_PER_1000KCAL" | "SOFAAS_PCT_ENERGY";

export const MODERATION_METRIC_UNIT: Readonly<Record<ModerationMetric, "%VET" | "g/1000kcal">> = {
  SATURATED_FAT_PCT_ENERGY: "%VET",
  SODIUM_G_PER_1000KCAL: "g/1000kcal",
  SOFAAS_PCT_ENERGY: "%VET",
};

export type ComponentParams = AdequacyComponentParams | ModerationComponentParams;

export interface IqdParameters {
  readonly id: string;
  readonly version: string;
  readonly reference: string;
  readonly kcalPerPortion: Readonly<Record<FoodGroup, SourcedValue<number>>>;
  /**
   * Regra das leguminosas (Previdelli et al., 2011): a energia das leguminosas
   * completa o componente de carnes até o máximo; o excedente é computado nos
   * grupos de vegetais. `legumeExcessKcalPerVegetablePortion` define como converter
   * o excedente (kcal) em porções de vegetais.
   */
  readonly legumeRule: {
    readonly enabled: boolean;
    readonly legumeExcessKcalPerVegetablePortion: SourcedValue<number>;
  };
  readonly components: readonly ComponentParams[];
}

const PREVIDELLI_2011 =
  "Previdelli AN et al. Índice de Qualidade da Dieta Revisado para população brasileira. Rev Saúde Pública 2011;45(4):794-8. doi:10.1590/S0034-89102011005000035";
const GUIA_2006 =
  "Brasil. Ministério da Saúde. Guia alimentar para a população brasileira, 2006 (porções baseadas em Philippi et al., 1999)";
const VERIFY = "Valor a conferir na fonte primária antes de uso em pesquisa.";

const adequacy = (
  id: IqdComponentId,
  label: string,
  maxScore: number,
  target: number,
): AdequacyComponentParams => ({
  kind: "adequacao",
  id,
  label,
  maxScore,
  targetPer1000Kcal: { value: target, source: PREVIDELLI_2011 },
});

export const IQD_R_2011: IqdParameters = {
  id: "IQD-R",
  version: "2011.1",
  reference: PREVIDELLI_2011,
  kcalPerPortion: {
    FRUTA_INTEIRA: { value: 70, source: GUIA_2006, note: VERIFY },
    SUCO_FRUTA_NATURAL: { value: 70, source: GUIA_2006, note: VERIFY },
    HORTALICA_VERDE_ESCURA_ALARANJADA: { value: 15, source: GUIA_2006, note: VERIFY },
    HORTALICA_OUTRA: { value: 15, source: GUIA_2006, note: VERIFY },
    LEGUMINOSA: { value: 55, source: GUIA_2006, note: VERIFY },
    CEREAL_INTEGRAL: { value: 150, source: GUIA_2006, note: VERIFY },
    CEREAL_RAIZ_TUBERCULO: { value: 150, source: GUIA_2006, note: VERIFY },
    LEITE_DERIVADOS: { value: 120, source: GUIA_2006, note: VERIFY },
    CARNE_OVO: {
      value: 190,
      source: PREVIDELLI_2011,
      note: "Artigo explicita 1 porção = 190 kcal para carnes, ovos e leguminosas.",
    },
    OLEO_OLEAGINOSA: { value: 73, source: GUIA_2006, note: VERIFY },
  },
  legumeRule: {
    enabled: true,
    legumeExcessKcalPerVegetablePortion: {
      value: 55,
      source: "Premissa NutraBem",
      note: "O artigo não define o fator de conversão do excedente; adotada a kcal da porção de leguminosa. Configurável.",
    },
  },
  components: [
    adequacy("FRUTAS_TOTAIS", "Frutas totais", 5, 1.0),
    adequacy("FRUTAS_INTEGRAIS", "Frutas integrais (sem sucos)", 5, 0.5),
    adequacy("VEGETAIS_TOTAIS", "Vegetais totais", 5, 1.0),
    adequacy(
      "VEGETAIS_VERDE_ESCUROS_ALARANJADOS_LEGUMINOSAS",
      "Vegetais verde-escuros, alaranjados e leguminosas",
      5,
      0.5,
    ),
    adequacy("CEREAIS_TOTAIS", "Cereais totais (inclui raízes e tubérculos)", 5, 2.0),
    adequacy("CEREAIS_INTEGRAIS", "Cereais integrais", 5, 1.0),
    adequacy("LEITE_DERIVADOS", "Leite e derivados", 10, 1.5),
    adequacy("CARNES_OVOS_LEGUMINOSAS", "Carnes, ovos e leguminosas", 10, 1.0),
    adequacy("OLEOS", "Óleos (inclui oleaginosas e gordura de peixe)", 10, 0.5),
    {
      kind: "moderacao",
      id: "GORDURA_SATURADA",
      label: "Gordura saturada",
      metric: "SATURATED_FAT_PCT_ENERGY",
      maxScore: 10,
      best: { value: 7, source: PREVIDELLI_2011 },
      worst: { value: 15, source: PREVIDELLI_2011 },
      intermediate: { at: { value: 10, source: PREVIDELLI_2011 }, score: 8 },
    },
    {
      kind: "moderacao",
      id: "SODIO",
      label: "Sódio",
      metric: "SODIUM_G_PER_1000KCAL",
      maxScore: 10,
      best: {
        value: 0.7,
        source: PREVIDELLI_2011,
        note: "A tabela do artigo traz ≤0,7 g/1.000 kcal; o texto de métodos menciona 0,75 g. Adotado o valor da tabela. Configurável.",
      },
      worst: { value: 2.0, source: PREVIDELLI_2011 },
      intermediate: { at: { value: 1.0, source: PREVIDELLI_2011 }, score: 8 },
    },
    {
      kind: "moderacao",
      id: "GORD_AA",
      label: "Calorias de gordura sólida, álcool e açúcar de adição (Gord_AA)",
      metric: "SOFAAS_PCT_ENERGY",
      maxScore: 20,
      best: { value: 10, source: PREVIDELLI_2011 },
      worst: { value: 35, source: PREVIDELLI_2011 },
    },
  ],
};
