import { describe, expect, it } from "vitest";
import { APP_SHELL, NEVER_CACHE, serviceWorkerSource } from "./service-worker";

describe("service worker", () => {
  it("é JavaScript válido e versionado pelo build", () => {
    const src = serviceWorkerSource("abc_123");
    expect(() => new Function(src)).not.toThrow();
    expect(src).toContain('"abc_123"');
  });

  it("não deixa a versão injetar código", () => {
    expect(serviceWorkerSource('x";alert(1);"')).toContain('const VERSION = "xalert1"');
  });

  it("nunca guarda rotas de API, Pro ou autenticação e não pré-carrega áreas sensíveis", () => {
    expect(NEVER_CACHE).toEqual(expect.arrayContaining(["/api/", "/pro", "/entrar"]));
    for (const path of APP_SHELL) {
      expect(NEVER_CACHE.some((p) => path.startsWith(p))).toBe(false);
    }
  });
});

describe("service worker em vários idiomas", () => {
  it("pré-carrega as páginas de todos os idiomas", () => {
    expect(APP_SHELL).toEqual(expect.arrayContaining(["/diario", "/en/diario", "/es/iqd", "/es"]));
  });

  it("não guarda áreas sensíveis em nenhum idioma", () => {
    const src = serviceWorkerSource("v1");
    const neverCache = new Function(
      `${src.slice(src.indexOf("const NEVER"), src.indexOf("self.addEventListener"))}; return neverCache;`,
    )() as (url: URL) => boolean;
    for (const p of [
      "/en/pro",
      "/es/entrar",
      "/pro/paciente",
      "/api/estado",
      "/es/redefinir-senha",
    ]) {
      expect(neverCache(new URL(`https://x${p}`))).toBe(true);
    }
    for (const p of ["/en/diario", "/es", "/privacidade", "/es/privacidade"]) {
      expect(neverCache(new URL(`https://x${p}`))).toBe(false);
    }
  });
});
