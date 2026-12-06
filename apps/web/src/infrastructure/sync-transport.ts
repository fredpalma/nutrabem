import { createAuthClient } from "better-auth/client";
import { parseAppState } from "@/application/state-schema";
import type { ServerSnapshot, SyncMeta } from "@/application/sync";
import type { AppState } from "@/application/types";

export interface AccountStatus {
  readonly syncEnabled: boolean;
  readonly passwordResetEnabled?: boolean;
  readonly user: {
    readonly id: string;
    readonly email: string;
    readonly role?: "USUARIO" | "PROFISSIONAL" | "PESQUISADOR" | "ADMIN";
  } | null;
}

export type PushResult =
  | { readonly kind: "ok"; readonly revision: number }
  | { readonly kind: "conflito" }
  | { readonly kind: "sem_sessao" };

/** Erro de rede (offline/servidor fora): o app segue local e tenta de novo depois. */
export class OfflineError extends Error {}

export interface SyncTransport {
  status(): Promise<AccountStatus>;
  pull(): Promise<ServerSnapshot>;
  push(baseRevision: number, state: AppState): Promise<PushResult>;
  signIn(email: string, password: string): Promise<AuthErrorCode | null>;
  signUp(email: string, password: string): Promise<AuthErrorCode | null>;
  signOut(): Promise<void>;
  deleteAccount(password: string): Promise<AuthErrorCode | null>;
  exportAccount(): Promise<string>;
  /** redirectTo: caminho da página de nova senha no idioma da pessoa (ex.: /en/redefinir-senha). */
  requestPasswordReset(email: string, redirectTo?: string): Promise<AuthErrorCode | null>;
  resetPassword(token: string, newPassword: string): Promise<AuthErrorCode | null>;
}

async function call(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, { credentials: "same-origin", cache: "no-store", ...init });
  } catch {
    throw new OfflineError("Sem conexão.");
  }
}

/** Erros de conta como códigos; o texto vem do dicionário do idioma (t.authErrors). */
export type AuthErrorCode =
  | "INVALID_EMAIL_OR_PASSWORD"
  | "USER_EXISTS"
  | "PASSWORD_TOO_SHORT"
  | "PASSWORD_TOO_LONG"
  | "INVALID_EMAIL"
  | "INVALID_PASSWORD"
  | "INVALID_TOKEN"
  | "RESET_DISABLED"
  | "RATE_LIMITED"
  | "SYNC_UNAVAILABLE"
  | "OFFLINE"
  | "GENERIC";

const CODES: Record<string, AuthErrorCode> = {
  INVALID_EMAIL_OR_PASSWORD: "INVALID_EMAIL_OR_PASSWORD",
  USER_ALREADY_EXISTS: "USER_EXISTS",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "USER_EXISTS",
  PASSWORD_TOO_SHORT: "PASSWORD_TOO_SHORT",
  PASSWORD_TOO_LONG: "PASSWORD_TOO_LONG",
  INVALID_EMAIL: "INVALID_EMAIL",
  INVALID_PASSWORD: "INVALID_PASSWORD",
  INVALID_TOKEN: "INVALID_TOKEN",
  RESET_PASSWORD_DISABLED: "RESET_DISABLED",
};

function errorCode(
  error: { code?: string | undefined; status: number } | null,
): AuthErrorCode | null {
  if (!error) return null;
  if (error.status === 429) return "RATE_LIMITED";
  return (error.code && CODES[error.code]) || "GENERIC";
}

export function createHttpTransport(): SyncTransport {
  const auth = createAuthClient();
  return {
    async status() {
      const res = await call("/api/conta/status");
      if (!res.ok) return { syncEnabled: false, user: null };
      return (await res.json()) as AccountStatus;
    },
    async pull() {
      const res = await call("/api/estado");
      if (!res.ok) throw new OfflineError(`HTTP ${res.status}`);
      const body = (await res.json()) as { revision: number; state: unknown };
      return {
        revision: body.revision,
        state: body.state === null ? null : parseAppState(body.state),
      };
    },
    async push(baseRevision, state) {
      const res = await call("/api/estado", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseRevision, state }),
      });
      if (res.status === 409) return { kind: "conflito" };
      if (res.status === 401) return { kind: "sem_sessao" };
      if (!res.ok) throw new OfflineError(`HTTP ${res.status}`);
      return { kind: "ok", revision: ((await res.json()) as { revision: number }).revision };
    },
    async signIn(email, password) {
      const { error } = await auth.signIn.email({ email, password });
      return errorCode(error);
    },
    async signUp(email, password) {
      const { error } = await auth.signUp.email({ email, password, name: "" });
      return errorCode(error);
    },
    async signOut() {
      await auth.signOut();
    },
    async deleteAccount(password) {
      const { error } = await auth.deleteUser({ password });
      return errorCode(error);
    },
    async requestPasswordReset(email, redirectTo = "/redefinir-senha") {
      const { error } = await auth.requestPasswordReset({ email, redirectTo });
      return errorCode(error);
    },
    async resetPassword(token, newPassword) {
      const { error } = await auth.resetPassword({ token, newPassword });
      return errorCode(error);
    },
    async exportAccount() {
      const res = await call("/api/conta/exportar");
      if (!res.ok) throw new OfflineError(`HTTP ${res.status}`);
      return JSON.stringify(await res.json(), null, 2);
    },
  };
}

const META_KEY = "nutrabem:sync:v1";

export function loadSyncMeta(storage: Storage): SyncMeta | null {
  try {
    const raw = storage.getItem(META_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw) as Partial<SyncMeta>;
    return typeof m.userId === "string" &&
      typeof m.baseRevision === "number" &&
      typeof m.dirty === "boolean"
      ? { userId: m.userId, baseRevision: m.baseRevision, dirty: m.dirty }
      : null;
  } catch {
    return null;
  }
}

export function saveSyncMeta(storage: Storage, meta: SyncMeta | null): void {
  if (meta) storage.setItem(META_KEY, JSON.stringify(meta));
  else storage.removeItem(META_KEY);
}
