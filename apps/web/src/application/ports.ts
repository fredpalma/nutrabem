import type { AppState } from "./types";

/**
 * Porta de persistência. Fase 1: adaptador local (navegador).
 * Fase 2: adaptador HTTP/Prisma com autenticação, mantendo a mesma interface.
 */
export interface StateRepository {
  load(): AppState;
  save(state: AppState): void;
  /** Exportação de dados (LGPD art. 18, V — portabilidade). */
  exportJson(): string;
  /** Eliminação de dados (LGPD art. 18, VI). */
  clear(): void;
}
