import { TACO_CITATION, TACO_META } from "./taco";

/**
 * Registro das fontes de dados usadas nos cálculos: referência completa, versão, licença e
 * checksum (SHA-256) dos arquivos de origem. Exibido no app, nos relatórios e no JSON exportado.
 */
export interface DataSource {
  readonly id: string;
  /** Nome curto exibido em listas e nas medidas caseiras. */
  readonly label: string;
  /** Para que a fonte é usada no NutraBem. */
  readonly role: string;
  /** Referência completa (ABNT). */
  readonly citation: string;
  readonly version: string;
  readonly url: string;
  readonly license: string;
  readonly files: readonly {
    readonly name: string;
    readonly sha256: string;
    readonly note: string;
  }[];
}

const pofMeasures = TACO_META.measureSources.find((m) => m.label === "POF 2008-2009");

export const DATA_SOURCES: readonly DataSource[] = [
  {
    id: "TACO",
    label: "TACO 4ª ed.",
    role: "Composição nutricional dos alimentos (por 100 g).",
    citation: TACO_CITATION,
    version: TACO_META.version,
    url: "https://nepa.unicamp.br/publicacoes/tabela-taco-pdf/",
    license: "Reprodução parcial ou total permitida desde que citada a fonte (texto da obra).",
    files: [
      {
        name: "taco-4ed.csv (extraído do PDF oficial)",
        sha256: TACO_META.sourceSha256,
        note: "Composição importada.",
      },
    ],
  },
  {
    id: "POF-2008-2009-MEDIDAS",
    label: "POF 2008-2009",
    role: "Peso em gramas das medidas caseiras (colher, concha, unidade…).",
    citation:
      "IBGE. Pesquisa de orçamentos familiares 2008-2009: tabela de medidas referidas para os alimentos consumidos no Brasil. Rio de Janeiro: IBGE, 2011. 540 p. ISBN 978-85-240-4196-9.",
    version: "2008-2009 (publicação 2011; arquivo tabelamedidas_bd.xls)",
    url: "https://ftp.ibge.gov.br/Orcamentos_Familiares/Pesquisa_de_Orcamentos_Familiares_2008_2009/Tabela_de_Medidas_Referidas_para_os_Alimentos_Consumidos_no_Brasil/",
    license: "Dado público do IBGE; uso com citação da fonte. Acesso em: 5 dez. 2026.",
    files: [
      {
        name: "tabelamedidas_bd.zip (IBGE)",
        sha256: "3d0ff06acf0b55c22a621f57e6fb218d4505af204ed2be1571bfbe02fbab17c9",
        note: "Arquivo original baixado do FTP do IBGE.",
      },
      ...(pofMeasures
        ? [
            {
              name: pofMeasures.file,
              sha256: pofMeasures.sha256,
              note: `Medidas vinculadas a ${pofMeasures.foods} alimentos da TACO (vínculo por regras; ver tools/importer/pof).`,
            },
          ]
        : []),
    ],
  },
];

/** Linha curta para rodapés: "TACO 4ª ed. (...); POF 2008-2009 (...)". */
export function dataSourcesFootnote(): string {
  return DATA_SOURCES.map((s) => s.citation).join(" ");
}
