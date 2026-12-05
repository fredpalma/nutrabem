import type { Sealed } from "./crypto";

export interface StoredState {
  readonly revision: number;
  readonly sealed: Sealed;
}

/** Porta de armazenamento do estado cifrado (o servidor nunca grava em claro). */
export interface StateStore {
  get(userId: string): Promise<StoredState | null>;
  /**
   * Grava somente se a revisão atual for `expectedRevision` (0 = ainda não existe).
   * Retorna a nova revisão ou `null` em conflito.
   */
  put(userId: string, expectedRevision: number, sealed: Sealed): Promise<number | null>;
}

/** Implementação em memória para testes. */
export class MemoryStateStore implements StateStore {
  readonly docs = new Map<string, StoredState>();

  async get(userId: string): Promise<StoredState | null> {
    return this.docs.get(userId) ?? null;
  }

  async put(userId: string, expectedRevision: number, sealed: Sealed): Promise<number | null> {
    const current = this.docs.get(userId)?.revision ?? 0;
    if (current !== expectedRevision) return null;
    const revision = current + 1;
    this.docs.set(userId, { revision, sealed });
    return revision;
  }
}
