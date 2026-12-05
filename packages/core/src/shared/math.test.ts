import { describe, expect, it } from "vitest";
import { clamp, isFiniteNonNegative, lerp, roundTo } from "./math";

describe("math", () => {
  it("clamp/lerp", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(lerp(5, 0, 0, 10, 100)).toBe(50);
    expect(lerp(20, 0, 0, 10, 100)).toBe(100);
    expect(lerp(1, 2, 7, 2, 9)).toBe(7);
  });
  it("roundTo arredonda half-away-from-zero", () => {
    expect(roundTo(2.345, 2)).toBe(2.35);
    expect(roundTo(-2.345, 2)).toBe(-2.35);
    expect(roundTo(1.005, 2)).toBe(1.01);
  });
  it("isFiniteNonNegative", () => {
    expect(isFiniteNonNegative(0)).toBe(true);
    expect(isFiniteNonNegative(-0.1)).toBe(false);
    expect(isFiniteNonNegative(Infinity)).toBe(false);
  });
});
