import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

import type { Keyring } from "./keyring";

/**
 * Criptografia de dados de saúde na aplicação (AES-256-GCM). O AAD amarra o texto cifrado
 * ao usuário: um registro copiado para outra conta não decifra. Cada registro guarda a
 * versão da chave usada, o que permite rotação sem indisponibilidade.
 */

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

export function seal(keyring: Keyring, userId: string, plaintext: string): Sealed {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyring.current, iv);
  cipher.setAAD(aad(userId));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    keyVersion: keyring.currentVersion,
    iv: bytes(iv),
    authTag: bytes(cipher.getAuthTag()),
    ciphertext: bytes(ciphertext),
  };
}

export function open(keyring: Keyring, userId: string, sealed: Sealed): string {
  const key = keyring.get(sealed.keyVersion);
  if (!key) throw new Error(`Versão de chave desconhecida: ${sealed.keyVersion}.`);
  const decipher = createDecipheriv("aes-256-gcm", key, sealed.iv);
  decipher.setAAD(aad(userId));
  decipher.setAuthTag(sealed.authTag);
  return Buffer.concat([decipher.update(sealed.ciphertext), decipher.final()]).toString("utf8");
}

/** Pseudônimo estável e não reversível para trilhas de auditoria. */
export function actorHash(secret: string, userId: string): string {
  return createHmac("sha256", secret).update(`audit:${userId}`).digest("hex");
}

/** Recifra com a chave atual (rotação). Retorna `null` se já estiver na chave atual. */
export function reseal(keyring: Keyring, userId: string, sealed: Sealed): Sealed | null {
  if (sealed.keyVersion === keyring.currentVersion) return null;
  return seal(keyring, userId, open(keyring, userId, sealed));
}
