import { randomBytes } from "node:crypto";
import { createPrismaClient } from "@nutrabem/db";
import { EMPTY_STATE } from "@/application/diary";
import { createKeyring } from "./keyring";
import { PrismaStateStore } from "./prisma-state-store";
import { readState, writeState } from "./state-service";

/**
 * Integração com PostgreSQL real (CI sobe um serviço e aplica as migrações).
 * Localmente: TEST_DATABASE_URL=postgresql://... pnpm --filter @nutrabem/web test
 */
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("PrismaStateStore (PostgreSQL)", () => {
  const db = createPrismaClient(url ?? "");
  const deps = {
    store: new PrismaStateStore(db),
    keyring: createKeyring(1, new Map([[1, randomBytes(32)]])),
  };
  const userId = `teste-${Date.now()}`;

  beforeAll(async () => {
    await db.user.create({ data: { id: userId, email: `${userId}@exemplo.invalid` } });
  });
  afterAll(async () => {
    await db.user.deleteMany({ where: { id: userId } });
    await db.$disconnect();
  });

  it("grava, detecta conflito e apaga em cascata com o usuário", async () => {
    const state = { ...EMPTY_STATE, weights: [{ date: "2026-12-05", weightKg: 70 }] };
    const body = (rev: number) => JSON.stringify({ baseRevision: rev, state });
    expect(await writeState(deps, userId, body(0))).toEqual({ status: 200, revision: 1 });
    expect(await writeState(deps, userId, body(0))).toEqual({ status: 409, revision: 1 });
    expect(await writeState(deps, userId, body(1))).toEqual({ status: 200, revision: 2 });
    expect(await readState(deps, userId)).toEqual({ revision: 2, state });

    const row = await db.userStateDocument.findUniqueOrThrow({ where: { userId } });
    expect(Buffer.from(row.ciphertext).toString("utf8")).not.toContain("weightKg");

    await db.user.delete({ where: { id: userId } });
    expect(await db.userStateDocument.count({ where: { userId } })).toBe(0);
  });
});
