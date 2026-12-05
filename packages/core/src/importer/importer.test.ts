import { describe, expect, it } from "vitest";
import { csvToRecords, parseCsv } from "./csv";
import {
  importFoodTable,
  measureSlug,
  mergeMeasureRecords,
  parseAllocations,
  parseCurationRecords,
  parseNumberCell,
} from "./food-table";
import type { ColumnMapping } from "./food-table";

describe("parseCsv", () => {
  it("detecta ';', trata aspas, aspas escapadas, CRLF e BOM", () => {
    const rows = parseCsv('\uFEFFa;b;c\r\n1;"x;y";"diz ""oi"""\r\n2;"linha\nquebrada";\n\n');
    expect(rows).toEqual([
      ["a", "b", "c"],
      ["1", "x;y", 'diz "oi"'],
      ["2", "linha\nquebrada", ""],
    ]);
  });
  it("usa ',' quando predominante e aceita separador explícito", () => {
    expect(parseCsv("a,b\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    expect(parseCsv("a|b\n1|2", "|")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    expect(csvToRecords("")).toEqual([]);
  });
});

describe("parseNumberCell", () => {
  it.each([
    ["12,5", 12.5],
    ["1.234,5", 1234.5],
    ["3.5", 3.5],
    ["Tr", 0],
    ["NA", null],
    ["", null],
    ["*", null],
    ["abc", "invalid"],
    ["-2", "invalid"],
  ])("%s → %s", (raw, expected) => {
    expect(parseNumberCell(raw)).toBe(expected);
  });
});

describe("parseAllocations", () => {
  it("lê múltiplos grupos com justificativa contendo ':'", () => {
    expect(
      parseAllocations("CEREAL_INTEGRAL:0,7:grão inteiro|OLEO_OLEAGINOSA:0.3:óleo: preparo"),
    ).toEqual([
      { group: "CEREAL_INTEGRAL", energyShare: 0.7, rationale: "grão inteiro" },
      { group: "OLEO_OLEAGINOSA", energyShare: 0.3, rationale: "óleo: preparo" },
    ]);
    expect(parseAllocations("  ")).toEqual([]);
  });
  it("rejeita grupo desconhecido e fração inválida", () => {
    expect(() => parseAllocations("DOCE:1:x")).toThrow(/desconhecido/);
    expect(() => parseAllocations("CARNE_OVO:NA:x")).toThrow(/Fração/);
  });
});

const MAPPING: ColumnMapping = {
  code: "Número",
  name: "Descrição",
  nutrients: {
    energyKcal: "Energia (kcal)",
    proteinG: "Proteína (g)",
    carbohydrateG: "Carboidrato (g)",
    totalFatG: "Lipídeos (g)",
    saturatedFatG: "Saturados (g)",
    fiberG: "Fibra (g)",
    sodiumMg: "Sódio (mg)",
  },
};

// Dados SINTÉTICOS no formato de uma tabela de composição.
const TABLE = `Número;Descrição;Energia (kcal);Proteína (g);Carboidrato (g);Lipídeos (g);Saturados (g);Fibra (g);Sódio (mg)
1;Alimento A;100;2,5;20;1;0,2;Tr;5
2;Alimento B;50;1;10;NA;NA;1;Tr
3;Alimento C;NA;1;1;1;1;1;1
4;Alimento D;10;x;1;1;1;1;1
2;Alimento B duplicado;50;1;1;1;1;1;1
;Sem código;1;1;1;1;1;1;1
5;Alimento E;80;1;1;1;1;1;1
6;Alimento F;80;1;1;1;1;1;1`;

const CURATION = `code;allocations;sofaas_kcal;density_g_ml;measures
1;CEREAL_INTEGRAL:1:grão integral;0;;colher=25|xícara=160
2;;12;1,03;
5;CARNE_OVO:0,7:x|LEGUMINOSA:0,6:y;;;
9;FOO:1:x;;;
10;;abc;;
11;;;;medida=0`;

describe("importFoodTable", () => {
  const { curation, issues: curIssues } = parseCurationRecords(csvToRecords(CURATION));

  it("relata curadoria inválida sem interromper", () => {
    expect(curIssues.map((i) => i.code)).toEqual(["9", "10", "11"]);
    expect(curation.get("1")?.measures).toHaveLength(2);
    expect(curation.get("2")?.densityGPerMl).toBe(1.03);
  });

  it("importa, converte 'Tr'/'NA' e reporta problemas com linha e código", () => {
    const r = importFoodTable({
      table: "TESTE",
      version: "1",
      records: csvToRecords(TABLE),
      mapping: MAPPING,
      curation,
    });
    expect(r.foods.map((f) => f.id)).toEqual(["TESTE:1", "TESTE:2", "TESTE:6"]);
    const a = r.foods[0];
    expect(a?.nutrients.fiberG).toBe(0);
    expect(a?.source).toEqual({ table: "TESTE", version: "1", code: "1" });
    expect(r.foods[1]?.nutrients.sofaasKcal).toBe(12);
    const kinds = r.issues.map((i) => `${i.code}:${i.kind}`);
    expect(kinds).toEqual(
      expect.arrayContaining([
        "2:VALOR_AUSENTE",
        "3:VALOR_AUSENTE",
        "4:VALOR_INVALIDO",
        "2:CODIGO_DUPLICADO",
        ":VALOR_AUSENTE",
        "5:CURADORIA_INVALIDA",
        "6:SEM_CURADORIA",
      ]),
    );
    expect(r.stats).toEqual({ rows: 8, imported: 3, curated: 3, skipped: 5 });
  });

  it("com requireCuration, omite alimentos sem curadoria", () => {
    const r = importFoodTable({
      table: "TESTE",
      version: "1",
      records: csvToRecords(TABLE),
      mapping: MAPPING,
      curation,
      requireCuration: true,
    });
    expect(r.foods.map((f) => f.id)).toEqual(["TESTE:1", "TESTE:2"]);
  });
});

describe("mergeMeasureRecords", () => {
  const base = parseCurationRecords([
    {
      code: "1",
      allocations: "",
      sofaas_kcal: "0",
      density_g_ml: "",
      measures: "colher de sopa=20",
    },
  ]).curation;

  it("acrescenta medidas da fonte com id estável e origem, sem sobrescrever a curadoria", () => {
    const { curation, issues, merged } = mergeMeasureRecords(
      base,
      [
        { code: "1", measures: "Colher de sopa=25|Xícara de chá=100|Porção=0" },
        { code: "9", measures: "Unidade=50" },
      ],
      { label: "POF 2008-2009", idPrefix: "pof" },
    );
    expect(merged).toBe(1);
    expect(curation.get("1")?.measures).toEqual([
      { id: "m1", label: "colher de sopa", grams: 20 },
      { id: "pof-xicara-de-cha", label: "Xícara de chá", grams: 100, source: "POF 2008-2009" },
    ]);
    expect(issues.map((i) => [i.code, i.kind])).toEqual([
      ["1", "CURADORIA_INVALIDA"],
      ["9", "SEM_CURADORIA"],
    ]);
    expect(base.get("1")?.measures).toHaveLength(1); // entrada não é mutada
  });

  it("gera slugs sem acento", () => {
    expect(measureSlug(" Colher de arroz/servir ")).toBe("colher-de-arroz-servir");
  });
});
