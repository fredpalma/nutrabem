import { randomBytes } from "node:crypto";
import { EMPTY_STATE } from "@/application/diary";
import { readState, writeState } from "./state-service";
import { createKeyring } from "./keyring";
import { MemoryStateStore } from "./state-store";

const keyring = createKeyring(1, new Map([[1, randomBytes(32)]]));
const state = { ...EMPTY_STATE, weights: [{ date: "2026-12-05", weightKg: 71.5 }] };
const body = (baseRevision: unknown, s: unknown = state) =>
  JSON.stringify({ baseRevision, state: s });

describe("serviço de estado", () => {
  it("conta nova: lê vazio, grava revisão 1 e lê de volta", async () => {
    const deps = { store: new MemoryStateStore(), keyring };
    expect(await readState(deps, "u1")).toEqual({ revision: 0, state: null });
    expect(await writeState(deps, "u1", body(0))).toEqual({ status: 200, revision: 1 });
    expect(await readState(deps, "u1")).toEqual({ revision: 1, state });
  });

  it("grava cifrado (sem dados em claro no armazenamento)", async () => {
    const store = new MemoryStateStore();
    await writeState({ store, keyring }, "u1", body(0));
    const raw = Buffer.from(store.docs.get("u1")?.sealed.ciphertext ?? []).toString("utf8");
    expect(raw).not.toContain("71.5");
    expect(raw).not.toContain("weights");
  });

  it("recusa revisão desatualizada com 409 e informa a atual", async () => {
    const deps = { store: new MemoryStateStore(), keyring };
    await writeState(deps, "u1", body(0));
    await writeState(deps, "u1", body(1));
    expect(await writeState(deps, "u1", body(1))).toEqual({ status: 409, revision: 2 });
  });

  it("isola usuários", async () => {
    const deps = { store: new MemoryStateStore(), keyring };
    await writeState(deps, "u1", body(0));
    expect(await readState(deps, "u2")).toEqual({ revision: 0, state: null });
  });

  it.each([
    ["JSON inválido", "{", 400],
    ["revisão negativa", body(-1), 400],
    ["revisão não inteira", body(1.5), 400],
    ["estado sem schemaVersion", body(0, { entries: [] }), 400],
    [
      "quantidade negativa",
      body(0, { ...EMPTY_STATE, weights: [{ date: "2026-12-05", weightKg: -1 }] }),
      400,
    ],
    [
      "data malformada",
      body(0, { ...EMPTY_STATE, weights: [{ date: "05/12/2026", weightKg: 70 }] }),
      400,
    ],
  ])("rejeita %s", async (_n, raw, status) => {
    const deps = { store: new MemoryStateStore(), keyring };
    expect((await writeState(deps, "u1", raw)).status).toBe(status);
  });

  it("rejeita corpo grande demais com 413", async () => {
    const deps = { store: new MemoryStateStore(), keyring };
    const big = "x".repeat(6 * 1024 * 1024);
    expect((await writeState(deps, "u1", big)).status).toBe(413);
  });

  it("descarta campos desconhecidos antes de gravar", async () => {
    const deps = { store: new MemoryStateStore(), keyring };
    await writeState(deps, "u1", body(0, { ...state, extra: "x" }));
    expect((await readState(deps, "u1")).state).toEqual(state);
  });
});
