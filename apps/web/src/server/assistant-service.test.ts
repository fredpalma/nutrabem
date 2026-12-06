import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./assistant-service";

describe("limite do assistente", () => {
  it("bloqueia acima do limite por pessoa e libera após a janela", () => {
    const allow = createRateLimiter(2, 1000);
    expect(allow("a", 0)).toBe(true);
    expect(allow("a", 10)).toBe(true);
    expect(allow("a", 20)).toBe(false);
    expect(allow("b", 20)).toBe(true);
    expect(allow("a", 1011)).toBe(true);
  });
});
