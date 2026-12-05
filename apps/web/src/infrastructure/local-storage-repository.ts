import { EMPTY_STATE } from "@/application/diary";
import type { StateRepository } from "@/application/ports";
import type { AppState } from "@/application/types";

const KEY = "nutrabem:v1";

function isAppState(value: unknown): value is AppState {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { schemaVersion?: unknown }).schemaVersion === 1 &&
    Array.isArray((value as { entries?: unknown }).entries)
  );
}

/**
 * Persistência apenas no navegador do usuário: nada é enviado a servidores na fase 1.
 * Nunca registra o conteúdo em console/log.
 */
export class LocalStorageRepository implements StateRepository {
  constructor(private readonly storage: Storage) {}

  load(): AppState {
    const raw = this.storage.getItem(KEY);
    if (!raw) return EMPTY_STATE;
    try {
      const parsed: unknown = JSON.parse(raw);
      return isAppState(parsed) ? { ...EMPTY_STATE, ...parsed } : EMPTY_STATE;
    } catch {
      return EMPTY_STATE;
    }
  }

  save(state: AppState): void {
    this.storage.setItem(KEY, JSON.stringify(state));
  }

  exportJson(): string {
    return JSON.stringify(
      { exportedAt: new Date().toISOString(), format: "nutrabem-export@1", data: this.load() },
      null,
      2,
    );
  }

  clear(): void {
    this.storage.removeItem(KEY);
  }
}
