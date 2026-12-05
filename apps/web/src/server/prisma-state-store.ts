import "server-only";
import type { PrismaClient } from "@nutrabem/db";
import type { StateStore, StoredState } from "./state-store";
import type { Sealed } from "./crypto";

export class PrismaStateStore implements StateStore {
  constructor(private readonly db: PrismaClient) {}

  async get(userId: string): Promise<StoredState | null> {
    const row = await this.db.userStateDocument.findUnique({ where: { userId } });
    if (!row) return null;
    return {
      revision: row.revision,
      sealed: {
        keyVersion: row.keyVersion,
        iv: row.iv,
        authTag: row.authTag,
        ciphertext: row.ciphertext,
      },
    };
  }

  async put(userId: string, expectedRevision: number, sealed: Sealed): Promise<number | null> {
    const data = {
      keyVersion: sealed.keyVersion,
      iv: sealed.iv,
      authTag: sealed.authTag,
      ciphertext: sealed.ciphertext,
    };
    if (expectedRevision === 0) {
      const existing = await this.db.userStateDocument.findUnique({
        where: { userId },
        select: { revision: true },
      });
      if (existing) return null;
      try {
        await this.db.userStateDocument.create({ data: { userId, revision: 1, ...data } });
        return 1;
      } catch {
        return null; // corrida: outro dispositivo criou primeiro
      }
    }
    const { count } = await this.db.userStateDocument.updateMany({
      where: { userId, revision: expectedRevision },
      data: { ...data, revision: { increment: 1 } },
    });
    return count === 1 ? expectedRevision + 1 : null;
  }
}
