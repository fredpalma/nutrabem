import { TACO_FOODS } from "@/data/taco";
import { toSuggestions } from "./assistant";

describe("assistente: mapeamento determinístico", () => {
  it("busca candidatos na TACO e só sugere gramas para g/ml", () => {
    const s = toSuggestions(
      {
        items: [
          { descricao: "arroz", quantidade: 150, unidade: "g", refeicao: "ALMOCO" },
          { descricao: "banana prata", quantidade: 1, unidade: "unidade", refeicao: null },
          { descricao: "xyzzy", quantidade: null, unidade: null, refeicao: null },
        ],
      },
      TACO_FOODS,
    );
    expect(s[0]?.candidatos[0]?.name).toMatch(/^Arroz/);
    expect(s[0]?.gramas).toBe(150);
    expect(s[0]?.refeicao).toBe("ALMOCO");
    expect(s[1]?.candidatos.some((c) => /Banana, prata/.test(c.name))).toBe(true);
    expect(s[1]?.gramas).toBeNull();
    expect(s[1]?.quantidadeTexto).toBe("1 unidade");
    expect(s[2]?.candidatos).toEqual([]);
  });

  it("ignora quantidades absurdas", () => {
    const [s] = toSuggestions(
      { items: [{ descricao: "arroz", quantidade: 90000, unidade: "g", refeicao: null }] },
      TACO_FOODS,
    );
    expect(s?.gramas).toBeNull();
  });
});
