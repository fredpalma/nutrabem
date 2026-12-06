import { describe, expect, it } from "vitest";
import { localePath, negotiateLocale, splitLocale } from "./config";

describe("idiomas", () => {
  it("monta caminhos com prefixo só fora do pt-BR e nunca na API", () => {
    expect(localePath("pt-BR", "/diario")).toBe("/diario");
    expect(localePath("en", "/diario")).toBe("/en/diario");
    expect(localePath("es", "/")).toBe("/es");
    expect(localePath("es", "/api/estado")).toBe("/api/estado");
    expect(localePath("en", "#conta")).toBe("#conta");
  });

  it("separa o prefixo do caminho visível", () => {
    expect(splitLocale("/en/iqd")).toEqual({ locale: "en", path: "/iqd" });
    expect(splitLocale("/es")).toEqual({ locale: "es", path: "/" });
    expect(splitLocale("/diario")).toEqual({ locale: "pt-BR", path: "/diario" });
    expect(splitLocale("/entrar")).toEqual({ locale: "pt-BR", path: "/entrar" });
    expect(splitLocale("/pt-BR/iqd")).toEqual({ locale: "pt-BR", path: "/iqd" });
    expect(splitLocale("/pt-BR")).toEqual({ locale: "pt-BR", path: "/" });
  });

  it("negocia o Accept-Language com pesos", () => {
    expect(negotiateLocale("es-AR,es;q=0.9,en;q=0.8")).toBe("es");
    expect(negotiateLocale("en-US,en;q=0.9")).toBe("en");
    expect(negotiateLocale("fr-FR,en;q=0.5,pt;q=0.8")).toBe("pt-BR");
    expect(negotiateLocale("de")).toBe("pt-BR");
    expect(negotiateLocale(null)).toBe("pt-BR");
  });
});
