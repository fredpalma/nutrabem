/**
 * Importa uma tabela de composição + arquivo de curadoria e gera um JSON versionado
 * (alimentos no formato do @nutrabem/core) e um relatório de problemas.
 *
 * Uso:
 *   pnpm --filter @nutrabem/importer import -- \
 *     --composicao taco.csv --mapeamento mapeamento.json --curadoria curadoria.csv \
 *     --tabela TACO --versao "4a-2011" --saida apps/web/src/data/generated/taco.json [--exigir-curadoria] \
 *     [--medidas medidas.csv --fonte-medidas "POF 2008-2009" --prefixo-medidas pof]
 *
 * O arquivo de saída NÃO deve ser versionado sem confirmar a licença da tabela de origem.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname } from "node:path";
import { parseArgs } from "node:util";
import {
  csvToRecords,
  importFoodTable,
  mergeMeasureRecords,
  parseCurationRecords,
} from "@nutrabem/core";
import type { ColumnMapping } from "@nutrabem/core";

const { values } = parseArgs({
  options: {
    composicao: { type: "string" },
    mapeamento: { type: "string" },
    curadoria: { type: "string" },
    tabela: { type: "string" },
    versao: { type: "string" },
    saida: { type: "string" },
    "exigir-curadoria": { type: "boolean", default: false },
    medidas: { type: "string" },
    "fonte-medidas": { type: "string" },
    "prefixo-medidas": { type: "string", default: "ext" },
  },
});

const required = ["composicao", "mapeamento", "curadoria", "tabela", "versao", "saida"] as const;
type Required = Record<(typeof required)[number], string>;

function requireArgs(v: typeof values): Required {
  const missing = required.filter((k) => !v[k]);
  if (missing.length) {
    process.stderr.write(
      `Parâmetros obrigatórios ausentes: ${missing.map((m) => `--${m}`).join(", ")}\n`,
    );
    process.exit(2);
  }
  return Object.fromEntries(required.map((k) => [k, String(v[k])])) as Required;
}

const args = requireArgs(values);

const compositionText = readFileSync(args.composicao, "utf8");
const mapping = JSON.parse(readFileSync(args.mapeamento, "utf8")) as ColumnMapping;
const parsed = parseCurationRecords(csvToRecords(readFileSync(args.curadoria, "utf8")));
let curation = parsed.curation;
const curationIssues = [...parsed.issues];
const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

/** Medidas caseiras de fonte externa (ex.: POF 2008-2009), com rastreabilidade por checksum. */
const measureSources: { label: string; file: string; sha256: string; foods: number }[] = [];
if (values.medidas) {
  if (!values["fonte-medidas"]) {
    process.stderr.write('--medidas exige --fonte-medidas (ex.: "POF 2008-2009").\n');
    process.exit(2);
  }
  const text = readFileSync(values.medidas, "utf8");
  const merged = mergeMeasureRecords(curation, csvToRecords(text), {
    label: values["fonte-medidas"],
    idPrefix: values["prefixo-medidas"] ?? "ext",
  });
  curation = merged.curation;
  curationIssues.push(...merged.issues);
  measureSources.push({
    label: values["fonte-medidas"],
    file: basename(values.medidas),
    sha256: sha256(text),
    foods: merged.merged,
  });
}

const result = importFoodTable({
  table: args.tabela,
  version: args.versao,
  records: csvToRecords(compositionText),
  mapping,
  curation,
  requireCuration: values["exigir-curadoria"] ?? false,
});

const output = {
  format: "nutrabem-foods@1",
  table: args.tabela,
  version: args.versao,
  sourceSha256: sha256(compositionText),
  ...(measureSources.length ? { measureSources } : {}),
  generatedAt: new Date().toISOString(),
  stats: result.stats,
  foods: result.foods,
};
mkdirSync(dirname(args.saida), { recursive: true });
writeFileSync(args.saida, `${JSON.stringify(output, null, 2)}\n`);

const allIssues = [
  ...curationIssues.map((i) => ({ ...i, arquivo: "curadoria" })),
  ...result.issues.map((i) => ({ ...i, arquivo: "composicao" })),
];
const byKind = allIssues.reduce<Record<string, number>>(
  (acc, i) => ({ ...acc, [i.kind]: (acc[i.kind] ?? 0) + 1 }),
  {},
);
process.stdout.write(
  [
    `Tabela ${values.tabela} ${values.versao}: ${result.stats.imported}/${result.stats.rows} alimentos importados, ${result.stats.curated} com curadoria.`,
    ...measureSources.map(
      (m) =>
        `Medidas ${m.label}: ${m.foods} alimentos (${m.file}, sha256 ${m.sha256.slice(0, 12)}…).`,
    ),
    `Problemas: ${allIssues.length} ${JSON.stringify(byKind)}`,
    ...allIssues
      .slice(0, 20)
      .map((i) => `  [${i.arquivo} linha ${i.line}] ${i.code} ${i.kind}: ${i.detail}`),
    `Saída: ${values.saida}`,
    "",
  ].join("\n"),
);
