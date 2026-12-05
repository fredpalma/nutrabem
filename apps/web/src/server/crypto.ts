import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

/**
 * Criptografia de dados de saúde na aplicação (AES-256-GCM). O AAD amarra o texto cifrado
 * ao usuário: um registro copiado para outra conta não decifra.
 */
export const CURRENT_KEY_VERSION = 1;

export interface Sealed {
  readonly keyVersion: number;
  readonly iv: Uint8Array<ArrayBuffer>;
  readonly authTag: Uint8Array<ArrayBuffer>;
  readonly ciphertext: Uint8Array<ArrayBuffer>;
}

function aad(userId: string): Buffer {
  return Buffer.from(`nutrabem:estado:v1:${userId}`, "utf8");
}

function bytes(b: Buffer): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(b.length));
  out.set(b);
  return out;
}

export function seal(key: Buffer, userId: string, plaintext: string): Sealed {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(aad(userId));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    keyVersion: CURRENT_KEY_VERSION,
    iv: bytes(iv),
    authTag: bytes(cipher.getAuthTag()),
    ciphertext: bytes(ciphertext),
  };
}

export function open(key: Buffer, userId: string, sealed: Sealed): string {
  if (sealed.keyVersion !== CURRENT_KEY_VERSION) {
    throw new Error("Versão de chave desconhecida.");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, sealed.iv);
  decipher.setAAD(aad(userId));
  decipher.setAuthTag(sealed.authTag);
  return Buffer.concat([decipher.update(sealed.ciphertext), decipher.final()]).toString("utf8");
}

/** Pseudônimo estável e não reversível para trilhas de auditoria. */
export function actorHash(secret: string, userId: string): string {
  return createHmac("sha256", secret).update(`audit:${userId}`).digest("hex");
}
