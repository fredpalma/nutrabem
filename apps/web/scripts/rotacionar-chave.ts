/**
 * Rotação da chave de criptografia dos dados de saúde.
 *
 * 1. Gere a nova chave (openssl rand -base64 32).
 * 2. No .env: a chave antiga vai para FIELD_ENCRYPTION_KEYS_PREVIOUS ("1:<antiga>"), a nova para
 *    FIELD_ENCRYPTION_KEY e FIELD_ENCRYPTION_KEY_VERSION passa a 2. Reinicie o app: ele já lê
 *    as duas e grava só com a nova.
 * 3. Rode este script para recifrar o que ainda está na chave antiga.
 * 4. Quando ele informar 0 pendentes, remova a chave antiga do .env.
 *
 * Uso: tsx scripts/rotacionar-chave.ts [--verificar]
 * Nunca imprime ids, e-mails ou conteúdo: só contagens.
 */
import { createPrismaClient } from "@nutrabem/db";
import { reseal } from "../src/server/crypto";
import { parseKeyring } from "../src/server/keyring";

const BATCH = 100;

function out(line: string): void {
  process.stdout.write(`${line}\n`);
}

async function main(): Promise<number> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL.");
  const keyring = parseKeyring(process.env);
  const onlyCheck = process.argv.includes("--verificar");
  const db = createPrismaClient(url);
  try {
    const [states, prescriptions] = await Promise.all([
      db.userStateDocument.groupBy({ by: ["keyVersion"], _count: { _all: true } }),
      db.prescription.groupBy({ by: ["keyVersion"], _count: { _all: true } }),
    ]);
    const counts = new Map<number, number>();
    for (const g of [...states, ...prescriptions]) {
      counts.set(g.keyVersion, (counts.get(g.keyVersion) ?? 0) + g._count._all);
    }
    const byVersion = [...counts].map(([keyVersion, n]) => ({ keyVersion, _count: { _all: n } }));
    out(
      `Chave atual: versão ${keyring.currentVersion}. Versões no chaveiro: ${keyring.versions.join(", ")}.`,
    );
    for (const g of byVersion) {
      const flag = keyring.get(g.keyVersion) ? "" : " (SEM CHAVE NO CHAVEIRO!)";
      out(`  versão ${g.keyVersion}: ${g._count._all} registro(s)${flag}`);
    }
    const pending = byVersion
      .filter((g) => g.keyVersion !== keyring.currentVersion)
      .reduce((n, g) => n + g._count._all, 0);
    if (onlyCheck || pending === 0) {
      out(`Pendentes: ${pending}.`);
      return pending === 0 ? 0 : 1;
    }

    let rotated = 0;
    let changedMeanwhile = 0;
    let failed = 0;
    let cursor: string | undefined;
    for (;;) {
      const rows = await db.userStateDocument.findMany({
        where: { keyVersion: { not: keyring.currentVersion } },
        orderBy: { userId: "asc" },
        take: BATCH,
        ...(cursor ? { cursor: { userId: cursor }, skip: 1 } : {}),
      });
      if (rows.length === 0) break;
      for (const row of rows) {
        try {
          const next = reseal(keyring, row.userId, row);
          if (!next) continue;
          // Só troca se ninguém gravou no meio; a revisão não muda (o conteúdo é o mesmo).
          const { count } = await db.userStateDocument.updateMany({
            where: { userId: row.userId, revision: row.revision, keyVersion: row.keyVersion },
            data: {
              keyVersion: next.keyVersion,
              iv: next.iv,
              authTag: next.authTag,
              ciphertext: next.ciphertext,
            },
          });
          if (count === 1) rotated += 1;
          else changedMeanwhile += 1; // gravado de novo pelo app, já com a chave atual
        } catch {
          failed += 1;
        }
      }
      cursor = rows.at(-1)?.userId;
    }
    // Prescrições (cifradas com o id do paciente).
    const presc = await db.prescription.findMany({
      where: { keyVersion: { not: keyring.currentVersion } },
      include: { link: { select: { patientId: true } } },
    });
    for (const row of presc) {
      try {
        const next = reseal(keyring, row.link.patientId, row, "prescricao");
        if (!next) continue;
        await db.prescription.update({
          where: { id: row.id },
          data: {
            keyVersion: next.keyVersion,
            iv: next.iv,
            authTag: next.authTag,
            ciphertext: next.ciphertext,
          },
        });
        rotated += 1;
      } catch {
        failed += 1;
      }
    }
    out(`Recifrados: ${rotated}. Atualizados pelo app durante a rotação: ${changedMeanwhile}.`);
    out(`Falhas: ${failed}.`);
    return failed === 0 ? 0 : 1;
  } finally {
    await db.$disconnect();
  }
}

main().then(
  (code) => process.exit(code),
  (e: unknown) => {
    process.stderr.write(`Erro: ${e instanceof Error ? e.message : "desconhecido"}\n`);
    process.exit(1);
  },
);
