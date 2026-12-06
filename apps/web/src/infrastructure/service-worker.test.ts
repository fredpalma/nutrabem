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
