import { EMPTY_STATE } from "./diary";
import { hasContent, reconcile } from "./sync";
import type { AppState } from "./types";

const withEntry: AppState = {
  ...EMPTY_STATE,
  entries: [
    {
      id: "e1",
      date: "2026-12-05",
      meal: "ALMOCO",
      foodId: "TACO:1",
      quantity: { unit: "g", amount: 100 },
      createdAt: "2026-12-05T12:00:00.000Z",
    },
  ],
};
const other: AppState = { ...EMPTY_STATE, weights: [{ date: "2026-12-01", weightKg: 70 }] };

describe("hasContent", () => {
  it("ignora combos de demonstração", () => {
    const demo = {
      ...EMPTY_STATE,
      combos: [{ id: "combo-cafe-habitual", name: "x", origin: "usuario" as const, items: [] }],
    };
    expect(hasContent(demo)).toBe(false);
    expect(hasContent(withEntry)).toBe(true);
  });
});

describe("reconcile", () => {
  it("servidor vazio: envia o local", () => {
    expect(reconcile("u1", withEntry, null, { revision: 0, state: null })).toEqual({
      kind: "enviar_local",
      baseRevision: 0,
    });
  });

  it("sem alterações locais e mesma revisão: em dia", () => {
    const meta = { userId: "u1", baseRevision: 3, dirty: false };
    expect(reconcile("u1", withEntry, meta, { revision: 3, state: withEntry }).kind).toBe("em_dia");
  });

  it("sem alterações locais e servidor mais novo: usa o servidor", () => {
    const meta = { userId: "u1", baseRevision: 3, dirty: false };
    expect(reconcile("u1", withEntry, meta, { revision: 5, state: other })).toEqual({
      kind: "usar_servidor",
      state: other,
      revision: 5,
    });
  });

  it("alterações locais sobre a revisão atual: envia", () => {
    const meta = { userId: "u1", baseRevision: 5, dirty: true };
    expect(reconcile("u1", withEntry, meta, { revision: 5, state: other }).kind).toBe(
      "enviar_local",
    );
  });

  it("alterações locais e servidor mudou: conflito, sem mesclar", () => {
    const meta = { userId: "u1", baseRevision: 4, dirty: true };
    expect(reconcile("u1", withEntry, meta, { revision: 5, state: other })).toEqual({
      kind: "conflito",
      server: other,
      serverRevision: 5,
    });
  });

  it("cache de outra conta com conteúdo: conflito (nunca mistura pessoas)", () => {
    const meta = { userId: "u2", baseRevision: 9, dirty: false };
    expect(reconcile("u1", withEntry, meta, { revision: 1, state: other }).kind).toBe("conflito");
  });

  it("cache de outra conta vazio: usa o servidor", () => {
    const meta = { userId: "u2", baseRevision: 9, dirty: false };
    expect(reconcile("u1", EMPTY_STATE, meta, { revision: 1, state: other }).kind).toBe(
      "usar_servidor",
    );
  });
});
