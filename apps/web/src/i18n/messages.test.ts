import { describe, expect, it } from "vitest";
import { en } from "./messages/en";
import { es } from "./messages/es";
import { ptBR } from "./messages/pt-BR";

type Leaf = string | ((...args: never[]) => unknown);

function leaves(obj: unknown, prefix = ""): [string, Leaf][] {
  if (typeof obj === "string" || typeof obj === "function") return [[prefix, obj as Leaf]];
  if (Array.isArray(obj)) return obj.flatMap((v, i) => leaves(v, `${prefix}[${i}]`));
  if (obj && typeof obj === "object") {
    return Object.entries(obj).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k));
  }
  return [];
}

describe("dicionários", () => {
  const pt = new Map(leaves(ptBR));

  for (const [name, dict] of [
    ["en", en],
    ["es", es],
  ] as const) {
    it(`${name} tem as mesmas chaves do pt-BR e nenhum texto vazio`, () => {
      const other = new Map(leaves(dict));
      const missing = [...pt.keys()].filter(
        (k) => !other.has(k) && !k.startsWith("sources.byId") && !k.startsWith("sources.fileNotes"),
      );
      expect(missing).toEqual([]);
      for (const [k, v] of other) {
        if (typeof v === "string") expect(v.trim(), k).not.toBe("");
      }
    });

    it(`${name} está de fato traduzido (não é cópia do pt-BR)`, () => {
      const strings = [...pt].filter(([, v]) => typeof v === "string") as [string, string][];
      const other = new Map(leaves(dict));
      const same = strings.filter(([k, v]) => other.get(k) === v && v.length > 12);
      // Alguns textos são iguais por natureza (siglas, nomes próprios); a grande maioria não.
      expect(same.length / strings.length).toBeLessThan(0.05);
    });
  }

  it("funções de texto aceitam os mesmos argumentos em todos os idiomas", () => {
    for (const dict of [ptBR, en, es]) {
      expect(dict.history.daysWith(3, 7)).toMatch(/3.*7/);
      expect(dict.conflict.items(1, 1)).toMatch(/1/);
      expect(dict.iqdPanel.legumeRule(null, "0,5")).toContain("0,5");
    }
  });
});
