import { randomBytes } from "node:crypto";
import { createPrismaClient } from "@nutrabem/db";
import { EMPTY_STATE } from "@/application/diary";
import { TACO_FOODS } from "@/data/taco";
import {
  acceptCareInvite,
  createCareInvite,
  decidePrescription,
  myPatients,
  patientSummary,
  pendingPrescriptions,
  prescribe,
  revokeCareLink,
} from "./care-service";
import { createKeyring } from "./keyring";
import { PrismaStateStore } from "./prisma-state-store";
import { createStudy, exportStudy, joinStudy, leaveStudy, myStudies } from "./research-service";
import { writeState } from "./state-service";

/** Integração com PostgreSQL real: estudos, vínculos e prescrições. */
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Pro (PostgreSQL)", () => {
  const db = createPrismaClient(url ?? "");
  const keyring = createKeyring(1, new Map([[1, randomBytes(32)]]));
  const state = { store: new PrismaStateStore(db), keyring };
  const now = new Date("2026-12-05T15:00:00Z");
  const base = {
    db,
    state,
    keyring,
    baseFoods: TACO_FOODS,
    baseById: new Map(TACO_FOODS.map((f) => [f.id, f])),
    timeZone: "America/Sao_Paulo",
    now: () => now,
  };
  const tag = `pro-${Date.now()}`;
  const ids = { pro: `${tag}-pro`, pac: `${tag}-pac`, pesq: `${tag}-pesq` };
  const food = TACO_FOODS[0]?.id ?? "";

  beforeAll(async () => {
    for (const [k, id] of Object.entries(ids)) {
      await db.user.create({
        data: {
          id,
          email: `${id}@exemplo.invalid`,
          role: k === "pro" ? "PROFISSIONAL" : k === "pesq" ? "PESQUISADOR" : "USUARIO",
        },
      });
    }
    const s = {
      ...EMPTY_STATE,
      profile: { sex: "feminino" as const, ageYears: 41, weightKg: 70, heightCm: 160 },
      entries: [
        {
          id: "e1",
          date: "2026-12-05",
          meal: "ALMOCO" as const,
          foodId: food,
          quantity: { unit: "g" as const, amount: 150 },
          createdAt: now.toISOString(),
        },
      ],
    };
    await writeState(state, ids.pac, JSON.stringify({ baseRevision: 0, state: s }));
  });
  afterAll(async () => {
    await db.user.deleteMany({ where: { id: { in: Object.values(ids) } } });
    await db.$disconnect();
  });

  it("vínculo, resumo, prescrição cifrada, decisão e revogação", async () => {
    const inv = await createCareInvite(db, ids.pro, now);
    expect(await acceptCareInvite(db, ids.pro, inv.code, now)).toEqual({
      ok: false,
      error: expect.stringContaining("outra conta"),
    });
    expect(await acceptCareInvite(db, ids.pac, inv.code.toLowerCase(), now)).toEqual({ ok: true });
    expect((await acceptCareInvite(db, ids.pac, inv.code, now)).ok).toBe(false); // uso único

    const [link] = await myPatients(db, ids.pro);
    expect(link?.patient).toBe(`${ids.pac}@exemplo.invalid`);
    const linkId = link?.linkId ?? "";

    const summary = await patientSummary(base, ids.pro, linkId, 3);
    expect(summary?.days.at(-1)?.status).toBe("ok");
    expect(summary?.profile.bmi).toBe(27.3);
    expect(await patientSummary(base, ids.pesq, linkId, 3)).toBeNull();

    expect((await prescribe(base, ids.pro, linkId, { energyKcal: 100 })).ok).toBe(false);
    expect(
      (
        await prescribe(base, ids.pro, linkId, {
          combos: [{ name: "x", items: [{ foodId: "nao-existe", grams: 10 }] }],
        })
      ).ok,
    ).toBe(false);
    const p = await prescribe(base, ids.pro, linkId, {
      energyKcal: 1800,
      combos: [{ name: "Almoço leve", items: [{ foodId: food, grams: 120 }] }],
    });
    expect(p.ok).toBe(true);
    const row = await db.prescription.findFirstOrThrow({ where: { linkId } });
    expect(Buffer.from(row.ciphertext).toString("utf8")).not.toContain("1800");

    const pending = await pendingPrescriptions(base, ids.pac);
    expect(pending).toHaveLength(1);
    expect(pending[0]?.payload.energyKcal).toBe(1800);
    expect(await decidePrescription(db, ids.pro, pending[0]?.id ?? "", true)).toBe(false);
    expect(await decidePrescription(db, ids.pac, pending[0]?.id ?? "", true)).toBe(true);
    expect(await pendingPrescriptions(base, ids.pac)).toHaveLength(0);

    expect(await revokeCareLink(db, ids.pac, linkId)).toBe(true);
    expect(await patientSummary(base, ids.pro, linkId, 3)).toBeNull();
    expect(
      await db.consent.count({
        where: { userId: ids.pac, purpose: "COMPARTILHAR_PROFISSIONAL", revokedAt: null },
      }),
    ).toBe(0);
  });

  it("estudo: TCLE versionado, exportação pseudonimizada e desistência", async () => {
    const study = await createStudy(db, ids.pesq, {
      title: "Estudo de teste",
      termVersion: "2.0",
      termText: "x".repeat(60),
    });
    expect((await joinStudy(db, ids.pac, study.inviteCode, "1.0", now)).ok).toBe(false);
    const j = await joinStudy(db, ids.pac, study.inviteCode, "2.0", now);
    expect(j.ok && j.code).toMatch(/^P-/);
    expect(await myStudies(db, ids.pac)).toHaveLength(1);

    const out = await exportStudy(base, study.id);
    expect(out.participants).toBe(1);
    expect(out.participantsCsv).toContain("feminino;40-49;");
    expect(out.daysCsv).toContain("2026-12-05;1;ok;1;");
    for (const csv of [out.participantsCsv, out.daysCsv]) {
      expect(csv).not.toContain(ids.pac);
      expect(csv).not.toContain("@");
    }

    await leaveStudy(db, ids.pac, study.id);
    expect((await exportStudy(base, study.id)).participants).toBe(0);
    expect(
      await db.consent.count({ where: { userId: ids.pac, studyId: study.id, revokedAt: null } }),
    ).toBe(0);
  });
});
