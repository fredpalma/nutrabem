import { DomainError } from "../shared/errors";
import { validateAllocations } from "../nutrition/portions";
import { FOOD_GROUPS } from "../nutrition/types";
import type {
  Food,
  FoodGroup,
  GroupAllocation,
  HouseholdMeasure,
  NutrientsPer100g,
} from "../nutrition/types";

/**
 * Importador genérico de tabelas de composição (TACO, TBCA, próprias).
 *
 * Duas entradas:
 * 1. Composição: uma linha por alimento, colunas mapeadas por `ColumnMapping`.
 * 2. Curadoria (arquivo separado, mantido pela equipe técnica): alocação de grupos do
 *    IQD, Gord_AA, densidade e medidas caseiras — informações que as tabelas não trazem.
 *
 * Nada é inventado: valor ausente/"NA" vira `null` e é reportado; "Tr" (traço) vira 0.
 */

export type NutrientField = keyof Omit<NutrientsPer100g, "sofaasKcal">;

export interface ColumnMapping {
  readonly code: string;
  readonly name: string;
  readonly nutrients: Readonly<Record<NutrientField, string>>;
}

export interface CurationRecord {
  readonly code: string;
  readonly allocations: readonly GroupAllocation[];
  readonly sofaasKcalPer100g?: number;
  readonly densityGPerMl?: number;
  readonly measures?: readonly HouseholdMeasure[];
}

export type ImportIssueKind =
  "VALOR_AUSENTE" | "VALOR_INVALIDO" | "SEM_CURADORIA" | "CURADORIA_INVALIDA" | "CODIGO_DUPLICADO";

export interface ImportIssue {
  readonly line: number;
  readonly code: string;
  readonly kind: ImportIssueKind;
  readonly detail: string;
}

export interface ImportResult {
  readonly foods: readonly Food[];
  readonly issues: readonly ImportIssue[];
  readonly stats: {
    readonly rows: number;
    readonly imported: number;
    readonly curated: number;
    readonly skipped: number;
  };
}

const TRACE = new Set(["tr", "traço", "traco"]);
const MISSING = new Set(["", "na", "n/a", "nd", "-", "*"]);

/** Número em formato brasileiro ou internacional; "Tr" = 0; ausente = null. */
export function parseNumberCell(raw: string): number | null | "invalid" {
  const v = raw.trim().toLowerCase();
  if (TRACE.has(v)) return 0;
  if (MISSING.has(v)) return null;
  const normalized = v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v;
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : "invalid";
}

/** Converte "GRUPO:fração:justificativa|GRUPO:fração:justificativa" em alocações. */
export function parseAllocations(raw: string): GroupAllocation[] {
  if (raw.trim() === "") return [];
  return raw.split("|").map((part) => {
    const [group = "", share = "", ...why] = part.split(":");
    const g = group.trim() as FoodGroup;
    if (!(FOOD_GROUPS as readonly string[]).includes(g)) {
      throw new DomainError("INVALID_ALLOCATION", `Grupo desconhecido: "${group}".`);
    }
    const s = parseNumberCell(share);
    if (typeof s !== "number") {
      throw new DomainError("INVALID_ALLOCATION", `Fração inválida para ${g}.`);
    }
    return { group: g, energyShare: s, rationale: why.join(":").trim() };
  });
}

/** Lê o CSV de curadoria: code;allocations;sofaas_kcal;density_g_ml;measures(label=g|...) */
export function parseCurationRecords(records: readonly Record<string, string>[]): {
  curation: Map<string, CurationRecord>;
  issues: ImportIssue[];
} {
  const curation = new Map<string, CurationRecord>();
  const issues: ImportIssue[] = [];
  records.forEach((r, idx) => {
    const code = r["code"] ?? "";
    const line = idx + 2;
    try {
      const sofaas = parseNumberCell(r["sofaas_kcal"] ?? "");
      const density = parseNumberCell(r["density_g_ml"] ?? "");
      if (sofaas === "invalid" || density === "invalid") {
        throw new DomainError("INVALID_ALLOCATION", "sofaas_kcal ou density_g_ml inválido.");
      }
      const measures = (r["measures"] ?? "")
        .split("|")
        .filter((m) => m.trim() !== "")
        .map((m, i) => {
          const [label = "", grams = ""] = m.split("=");
          const g = parseNumberCell(grams);
          if (typeof g !== "number" || g <= 0) {
            throw new DomainError("INVALID_ALLOCATION", `Medida inválida: "${m}".`);
          }
          return { id: `m${i + 1}`, label: label.trim(), grams: g };
        });
      curation.set(code, {
        code,
        allocations: parseAllocations(r["allocations"] ?? ""),
        ...(sofaas !== null ? { sofaasKcalPer100g: sofaas } : {}),
        ...(density !== null ? { densityGPerMl: density } : {}),
        measures,
      });
    } catch (e) {
      issues.push({
        line,
        code,
        kind: "CURADORIA_INVALIDA",
        detail: e instanceof Error ? e.message : String(e),
      });
    }
  });
  return { curation, issues };
}

/** Identificador estável de medida a partir do rótulo ("Colher de sopa" → "colher-de-sopa"). */
export function measureSlug(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Acrescenta medidas caseiras de uma fonte externa (ex.: POF 2008-2009) à curadoria.
 * Entrada: registros `code;measures(label=g|...)`. Medidas já presentes na curadoria (mesmo
 * rótulo) prevalecem; ids são estáveis (`<prefixo>-<rótulo>`) para não quebrar registros salvos.
 */
export function mergeMeasureRecords(
  curation: ReadonlyMap<string, CurationRecord>,
  records: readonly Record<string, string>[],
  source: { readonly label: string; readonly idPrefix: string },
): { curation: Map<string, CurationRecord>; issues: ImportIssue[]; merged: number } {
  const out = new Map(curation);
  const issues: ImportIssue[] = [];
  let merged = 0;
  records.forEach((r, idx) => {
    const code = (r["code"] ?? "").trim();
    const line = idx + 2;
    const cur = out.get(code);
    if (!cur) {
      issues.push({
        line,
        code,
        kind: "SEM_CURADORIA",
        detail: "Medidas para código sem curadoria.",
      });
      return;
    }
    const existing = cur.measures ?? [];
    const taken = new Set(existing.map((m) => measureSlug(m.label)));
    const added: HouseholdMeasure[] = [];
    for (const part of (r["measures"] ?? "").split("|")) {
      if (part.trim() === "") continue;
      const [label = "", grams = ""] = part.split("=");
      const g = parseNumberCell(grams);
      const slug = measureSlug(label);
      if (typeof g !== "number" || g <= 0 || slug === "") {
        issues.push({
          line,
          code,
          kind: "CURADORIA_INVALIDA",
          detail: `Medida inválida: "${part}".`,
        });
        continue;
      }
      if (taken.has(slug)) continue;
      taken.add(slug);
      added.push({
        id: `${source.idPrefix}-${slug}`,
        label: label.trim(),
        grams: g,
        source: source.label,
      });
    }
    if (added.length) {
      merged++;
      out.set(code, { ...cur, measures: [...existing, ...added] });
    }
  });
  return { curation: out, issues, merged };
}

export function importFoodTable(input: {
  readonly table: string;
  readonly version: string;
  readonly records: readonly Record<string, string>[];
  readonly mapping: ColumnMapping;
  readonly curation: ReadonlyMap<string, CurationRecord>;
  /** Se true, alimentos sem curadoria de grupos são omitidos (recomendado para cálculo do IQD). */
  readonly requireCuration?: boolean;
}): ImportResult {
  const issues: ImportIssue[] = [];
  const foods: Food[] = [];
  const seen = new Set<string>();
  let curated = 0;

  input.records.forEach((r, idx) => {
    const line = idx + 2;
    const code = (r[input.mapping.code] ?? "").trim();
    const name = (r[input.mapping.name] ?? "").trim();
    if (!code || !name) {
      issues.push({ line, code, kind: "VALOR_AUSENTE", detail: "Código ou nome ausente." });
      return;
    }
    if (seen.has(code)) {
      issues.push({ line, code, kind: "CODIGO_DUPLICADO", detail: `Código ${code} repetido.` });
      return;
    }
    seen.add(code);

    const nutrients: Partial<Record<NutrientField, number>> = {};
    let invalid = false;
    for (const [field, column] of Object.entries(input.mapping.nutrients) as [
      NutrientField,
      string,
    ][]) {
      const parsed = parseNumberCell(r[column] ?? "");
      if (parsed === "invalid") {
        issues.push({
          line,
          code,
          kind: "VALOR_INVALIDO",
          detail: `${column}: "${r[column] ?? ""}"`,
        });
        invalid = true;
      } else if (parsed === null) {
        if (field === "energyKcal") {
          issues.push({
            line,
            code,
            kind: "VALOR_AUSENTE",
            detail: `${column} (energia) ausente.`,
          });
          invalid = true;
        } else {
          issues.push({
            line,
            code,
            kind: "VALOR_AUSENTE",
            detail: `${column} não analisado; usado 0.`,
          });
          nutrients[field] = 0;
        }
      } else nutrients[field] = parsed;
    }
    if (invalid) return;

    const cur = input.curation.get(code);
    if (!cur) {
      issues.push({ line, code, kind: "SEM_CURADORIA", detail: "Sem alocação de grupos do IQD." });
      if (input.requireCuration) return;
    } else curated++;

    const food: Food = {
      id: `${input.table}:${code}`,
      name,
      source: { table: input.table, version: input.version, code },
      nutrients: {
        ...(nutrients as Record<NutrientField, number>),
        sofaasKcal: cur?.sofaasKcalPer100g ?? 0,
      },
      allocations: cur?.allocations ?? [],
      measures: cur?.measures ?? [],
      ...(cur?.densityGPerMl !== undefined ? { densityGPerMl: cur.densityGPerMl } : {}),
    };
    try {
      validateAllocations(food);
      foods.push(food);
    } catch (e) {
      issues.push({ line, code, kind: "CURADORIA_INVALIDA", detail: (e as Error).message });
    }
  });

  return {
    foods,
    issues,
    stats: {
      rows: input.records.length,
      imported: foods.length,
      curated,
      skipped: input.records.length - foods.length,
    },
  };
}
