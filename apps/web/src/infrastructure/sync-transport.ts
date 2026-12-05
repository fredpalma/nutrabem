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
  signIn(email: string, password: string): Promise<string | null>;
  signUp(email: string, password: string): Promise<string | null>;
  signOut(): Promise<void>;
  deleteAccount(password: string): Promise<string | null>;
  exportAccount(): Promise<string>;
  requestPasswordReset(email: string): Promise<string | null>;
  resetPassword(token: string, newPassword: string): Promise<string | null>;
}

async function call(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, { credentials: "same-origin", cache: "no-store", ...init });
  } catch {
    throw new OfflineError("Sem conexão.");
  }
}

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha incorretos.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail. Tente entrar.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail. Tente entrar.",
  PASSWORD_TOO_SHORT: "A senha precisa ter ao menos 10 caracteres.",
  PASSWORD_TOO_LONG: "A senha é longa demais.",
  INVALID_EMAIL: "Informe um e-mail válido.",
  INVALID_PASSWORD: "Senha incorreta.",
  INVALID_TOKEN: "O link de redefinição expirou ou já foi usado. Peça um novo.",
  RESET_PASSWORD_DISABLED: "A recuperação de senha não está ativa neste servidor.",
};

function message(error: { code?: string | undefined; status: number } | null): string | null {
  if (!error) return null;
  if (error.status === 429) return "Muitas tentativas. Aguarde um minuto e tente de novo.";
  return (error.code && MESSAGES[error.code]) || "Não foi possível concluir. Tente de novo.";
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
      return message(error);
    },
    async signUp(email, password) {
      const { error } = await auth.signUp.email({ email, password, name: "" });
      return message(error);
    },
    async signOut() {
      await auth.signOut();
    },
    async deleteAccount(password) {
      const { error } = await auth.deleteUser({ password });
      return message(error);
    },
    async requestPasswordReset(email) {
      const { error } = await auth.requestPasswordReset({ email, redirectTo: "/redefinir-senha" });
      return message(error);
    },
    async resetPassword(token, newPassword) {
      const { error } = await auth.resetPassword({ token, newPassword });
      return message(error);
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
