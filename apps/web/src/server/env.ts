import "server-only";
import { parseKeyring } from "./keyring";
import type { Keyring } from "./keyring";
import type { MailConfig } from "./mailer";

/**
 * Configuração do servidor. A sincronização com conta só liga quando banco, segredo de
 * sessão e chave de criptografia estão presentes; sem isso o app segue 100% local.
 * Valores nunca são registrados em log.
 */
export interface ServerConfig {
  readonly databaseUrl: string;
  readonly authSecret: string;
  readonly authUrl: string;
  readonly keyring: Keyring;
  /** SMTP para recuperação de senha; ausente = recuperação desativada. */
  readonly mail: MailConfig | null;
}

export function readServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig | null {
  const databaseUrl = env.DATABASE_URL?.trim();
  const authSecret = env.AUTH_SECRET?.trim();
  const keyB64 = env.FIELD_ENCRYPTION_KEY?.trim();
  if (!databaseUrl || !authSecret || !keyB64) return null;
  if (authSecret.length < 32) throw new Error("AUTH_SECRET deve ter ao menos 32 caracteres.");
  const smtpUrl = env.SMTP_URL?.trim();
  return {
    databaseUrl,
    authSecret,
    authUrl: env.AUTH_URL?.trim() || "http://localhost:3000",
    keyring: parseKeyring(env),
    mail: smtpUrl
      ? { smtpUrl, from: env.MAIL_FROM?.trim() || "NutraBem <nao-responda@localhost>" }
      : null,
  };
}

export function isSyncEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  try {
    return readServerConfig(env) !== null;
  } catch {
    return false;
  }
}
