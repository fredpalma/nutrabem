import { DEMO_COMBOS } from "@/data/demo-combos";
import type { AppState } from "./types";

const DEMO_IDS = new Set(DEMO_COMBOS.map((c) => c.id));

/**
 * Lógica pura de sincronização entre o navegador (cache offline) e o servidor.
 * Concorrência otimista: cada gravação informa a `baseRevision` que o cliente conhecia;
 * o servidor recusa (409) se outro dispositivo gravou antes. Nunca há mesclagem silenciosa:
 * em conflito, a pessoa escolhe qual versão manter.
 */
export interface SyncMeta {
  /** Conta à qual o cache local pertence (evita misturar pessoas no mesmo navegador). */
  readonly userId: string;
  /** Última revisão do servidor conhecida por este dispositivo (0 = nunca sincronizou). */
  readonly baseRevision: number;
  /** Há alterações locais ainda não enviadas. */
  readonly dirty: boolean;
}

export interface ServerSnapshot {
  readonly revision: number;
  readonly state: AppState | null;
}

export type SyncDecision =
  | { readonly kind: "usar_servidor"; readonly state: AppState; readonly revision: number }
  | { readonly kind: "enviar_local"; readonly baseRevision: number }
  | { readonly kind: "em_dia"; readonly revision: number }
  | {
      readonly kind: "conflito";
      readonly server: AppState;
      readonly serverRevision: number;
    };

export function hasContent(s: AppState): boolean {
  return (
    s.entries.length > 0 ||
    s.weights.length > 0 ||
    s.recipes.length > 0 ||
    Object.keys(s.hydrationMlByDate).length > 0 ||
    Object.keys(s.profile).length > 0 ||
    s.combos.some((c) => !DEMO_IDS.has(c.id))
  );
}

/**
 * Decide o que fazer ao conectar (login, abertura do app ou volta da conexão).
 * `meta` nulo ou de outra conta significa que o cache local não pertence a esta conta.
 */
export function reconcile(
  userId: string,
  local: AppState,
  meta: SyncMeta | null,
  server: ServerSnapshot,
): SyncDecision {
  const sameAccount = meta?.userId === userId;
  const localDirty = sameAccount ? meta.dirty : hasContent(local);
  const base = sameAccount ? meta.baseRevision : 0;

  if (server.state === null) {
    // Conta nova no servidor: sobe o que houver localmente (ou registra o vazio).
    return { kind: "enviar_local", baseRevision: server.revision };
  }
  if (!localDirty) {
    return server.revision === base && sameAccount
      ? { kind: "em_dia", revision: base }
      : { kind: "usar_servidor", state: server.state, revision: server.revision };
  }
  if (sameAccount && server.revision === base) {
    return { kind: "enviar_local", baseRevision: base };
  }
  return { kind: "conflito", server: server.state, serverRevision: server.revision };
}
