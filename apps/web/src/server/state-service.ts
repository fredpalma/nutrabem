import { MAX_STATE_BYTES, parseAppState } from "@/application/state-schema";
import type { AppState } from "@/application/types";
import { open, seal } from "./crypto";
import type { Keyring } from "./keyring";
import type { StateStore } from "./state-store";

export interface StateDeps {
  readonly store: StateStore;
  readonly keyring: Keyring;
}

export interface StateSnapshot {
  readonly revision: number;
  readonly state: AppState | null;
}

export async function readState(deps: StateDeps, userId: string): Promise<StateSnapshot> {
  const doc = await deps.store.get(userId);
  if (!doc) return { revision: 0, state: null };
  const state = parseAppState(JSON.parse(open(deps.keyring, userId, doc.sealed)));
  if (!state) throw new Error("Estado armazenado inválido.");
  return { revision: doc.revision, state };
}

export type WriteResult =
  | { readonly status: 200; readonly revision: number }
  | { readonly status: 400 | 413; readonly error: string }
  | { readonly status: 409; readonly revision: number };

/** Valida, cifra e grava com concorrência otimista. `rawBody` é o texto da requisição. */
export async function writeState(
  deps: StateDeps,
  userId: string,
  rawBody: string,
): Promise<WriteResult> {
  if (Buffer.byteLength(rawBody, "utf8") > MAX_STATE_BYTES + 1024) {
    return { status: 413, error: "Dados maiores que o limite permitido." };
  }
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return { status: 400, error: "JSON inválido." };
  }
  const { baseRevision, state } = (body ?? {}) as { baseRevision?: unknown; state?: unknown };
  if (typeof baseRevision !== "number" || !Number.isInteger(baseRevision) || baseRevision < 0) {
    return { status: 400, error: "baseRevision inválida." };
  }
  const parsed = parseAppState(state);
  if (!parsed) return { status: 400, error: "Estrutura de dados inválida." };

  const revision = await deps.store.put(
    userId,
    baseRevision,
    seal(deps.keyring, userId, JSON.stringify(parsed)),
  );
  if (revision === null) {
    const current = await deps.store.get(userId);
    return { status: 409, revision: current?.revision ?? 0 };
  }
  return { status: 200, revision };
}
