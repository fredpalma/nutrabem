/**
 * Chaves de criptografia dos dados de saúde, com versão, para permitir rotação:
 * - FIELD_ENCRYPTION_KEY: chave atual (32 bytes em base64), usada em toda nova gravação;
 * - FIELD_ENCRYPTION_KEY_VERSION: número da chave atual (padrão 1);
 * - FIELD_ENCRYPTION_KEYS_PREVIOUS: chaves antigas, só para leitura, no formato
 *   "1:base64,2:base64". Depois de rodar o script de rotação, podem ser removidas.
 */
export interface Keyring {
  readonly currentVersion: number;
  readonly current: Buffer;
  get(version: number): Buffer | undefined;
  readonly versions: readonly number[];
}

export function decodeKey(b64: string): Buffer | null {
  const key = Buffer.from(b64.trim(), "base64");
  return key.length === 32 ? key : null;
}

function parseVersion(raw: string, what: string): number {
  const v = Number(raw);
  if (!Number.isInteger(v) || v < 1) throw new Error(`${what}: versão de chave inválida.`);
  return v;
}

export function createKeyring(currentVersion: number, keys: ReadonlyMap<number, Buffer>): Keyring {
  const current = keys.get(currentVersion);
  if (!current) throw new Error("Chave atual ausente no chaveiro.");
  return {
    currentVersion,
    current,
    get: (v) => keys.get(v),
    versions: [...keys.keys()].sort((a, b) => a - b),
  };
}

export function parseKeyring(env: Record<string, string | undefined>): Keyring {
  const current = decodeKey(env.FIELD_ENCRYPTION_KEY ?? "");
  if (!current) throw new Error("FIELD_ENCRYPTION_KEY deve ser 32 bytes em base64.");
  const currentVersion = parseVersion(
    env.FIELD_ENCRYPTION_KEY_VERSION?.trim() || "1",
    "FIELD_ENCRYPTION_KEY_VERSION",
  );
  const keys = new Map<number, Buffer>([[currentVersion, current]]);
  for (const item of (env.FIELD_ENCRYPTION_KEYS_PREVIOUS ?? "").split(",")) {
    if (!item.trim()) continue;
    const sep = item.indexOf(":");
    if (sep < 0) throw new Error("FIELD_ENCRYPTION_KEYS_PREVIOUS: use o formato versão:base64.");
    const version = parseVersion(item.slice(0, sep).trim(), "FIELD_ENCRYPTION_KEYS_PREVIOUS");
    const key = decodeKey(item.slice(sep + 1));
    if (!key) throw new Error(`FIELD_ENCRYPTION_KEYS_PREVIOUS: chave ${version} inválida.`);
    if (keys.has(version)) throw new Error(`Versão de chave ${version} repetida.`);
    keys.set(version, key);
  }
  return createKeyring(currentVersion, keys);
}
