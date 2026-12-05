import "server-only";

/**
 * Configuração do servidor. A sincronização com conta só liga quando banco, segredo de
 * sessão e chave de criptografia estão presentes; sem isso o app segue 100% local.
 * Valores nunca são registrados em log.
 */
export interface ServerConfig {
  readonly databaseUrl: string;
  readonly authSecret: string;
  readonly authUrl: string;
  readonly encryptionKey: Buffer;
}

export function decodeKey(b64: string): Buffer | null {
  const key = Buffer.from(b64, "base64");
  return key.length === 32 ? key : null;
}

export function readServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig | null {
  const databaseUrl = env.DATABASE_URL?.trim();
  const authSecret = env.AUTH_SECRET?.trim();
  const keyB64 = env.FIELD_ENCRYPTION_KEY?.trim();
  if (!databaseUrl || !authSecret || !keyB64) return null;
  if (authSecret.length < 32) throw new Error("AUTH_SECRET deve ter ao menos 32 caracteres.");
  const encryptionKey = decodeKey(keyB64);
  if (!encryptionKey) throw new Error("FIELD_ENCRYPTION_KEY deve ser 32 bytes em base64.");
  return {
    databaseUrl,
    authSecret,
    authUrl: env.AUTH_URL?.trim() || "http://localhost:3000",
    encryptionKey,
  };
}

export function isSyncEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  try {
    return readServerConfig(env) !== null;
  } catch {
    return false;
  }
}
