import type { PrismaClient } from "@nutrabem/db";
import { prescriptionSchema } from "@/application/prescription";
import type { PrescriptionPayload, ReceivedPrescription } from "@/application/prescription";
import { bmiFor, energyTargetFor } from "@/application/profile";
import { buildCatalog } from "@/application/catalog";
import { dayRows } from "@/application/research";
import type { DayRow } from "@/application/research";
import type { Food } from "@nutrabem/core";
import { open, seal, shortCode } from "./crypto";
import type { Keyring } from "./keyring";
import { localDate } from "./research-service";
import { readState } from "./state-service";
import type { StateDeps } from "./state-service";
import { API_ERRORS } from "@/i18n/api-errors";

export const CARE_TERM_VERSION = "2026-12-05";
const INVITE_DAYS = 7;

export interface CareDeps {
  readonly db: PrismaClient;
  readonly state: StateDeps;
  readonly keyring: Keyring;
  /** Base de composição (TACO); receitas de cada pessoa entram no catálogo dela. */
  readonly baseFoods: readonly Food[];
  readonly baseById: ReadonlyMap<string, Food>;
  readonly timeZone: string;
  readonly now: () => Date;
}

export async function createCareInvite(db: PrismaClient, professionalId: string, now: Date) {
  await db.careInvite.deleteMany({
    where: { OR: [{ professionalId }, { expiresAt: { lt: now } }] },
  });
  const invite = await db.careInvite.create({
    data: {
      code: shortCode(8),
      professionalId,
      expiresAt: new Date(now.getTime() + INVITE_DAYS * 86_400_000),
    },
  });
  return { code: invite.code, expiresAt: invite.expiresAt };
}

export type AcceptResult = { ok: true } | { ok: false; error: string };

/** O paciente cria o vínculo com o código do profissional e consente o compartilhamento. */
export async function acceptCareInvite(
  db: PrismaClient,
  patientId: string,
  code: string,
  now: Date,
): Promise<AcceptResult> {
  const invite = await db.careInvite.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!invite || invite.expiresAt < now)
    return { ok: false, error: "Código inválido ou expirado." };
  if (invite.professionalId === patientId) {
    return { ok: false, error: "Use o código em outra conta (a do paciente)." };
  }
  await db.$transaction([
    db.careLink.upsert({
      where: {
        professionalId_patientId: { professionalId: invite.professionalId, patientId },
      },
      create: { professionalId: invite.professionalId, patientId },
      update: { revokedAt: null, createdAt: now },
    }),
    db.consent.create({
      data: {
        userId: patientId,
        purpose: "COMPARTILHAR_PROFISSIONAL",
        termVersion: CARE_TERM_VERSION,
      },
    }),
    db.careInvite.delete({ where: { code: invite.code } }), // uso único
  ]);
  return { ok: true };
}

export async function revokeCareLink(db: PrismaClient, patientId: string, linkId: string) {
  const now = new Date();
  const { count } = await db.careLink.updateMany({
    where: { id: linkId, patientId, revokedAt: null },
    data: { revokedAt: now },
  });
  if (count > 0) {
    const active = await db.careLink.count({ where: { patientId, revokedAt: null } });
    if (active === 0) {
      await db.consent.updateMany({
        where: { userId: patientId, purpose: "COMPARTILHAR_PROFISSIONAL", revokedAt: null },
        data: { revokedAt: now },
      });
    }
  }
  return count > 0;
}

export async function myProfessionals(db: PrismaClient, patientId: string) {
  const links = await db.careLink.findMany({
    where: { patientId, revokedAt: null },
    include: { professional: { select: { email: true } } },
    orderBy: { createdAt: "desc" },
  });
  return links.map((l) => ({
    linkId: l.id,
    professional: l.professional.email,
    since: l.createdAt,
  }));
}

export async function myPatients(db: PrismaClient, professionalId: string) {
  const links = await db.careLink.findMany({
    where: { professionalId, revokedAt: null },
    include: { patient: { select: { email: true } } },
    orderBy: { createdAt: "desc" },
  });
  return links.map((l) => ({ linkId: l.id, patient: l.patient.email, since: l.createdAt }));
}

async function activeLink(db: PrismaClient, professionalId: string, linkId: string) {
  return db.careLink.findFirst({ where: { id: linkId, professionalId, revokedAt: null } });
}

export interface PatientSummary {
  readonly patient: string;
  readonly profile: {
    readonly weightKg: number | null;
    readonly heightCm: number | null;
    readonly ageYears: number | null;
    readonly sex: string | null;
    readonly bmi: number | null;
    readonly bmiCategory: string | null;
    readonly energyTargetKcal: number | null;
    readonly energyTargetSource: string | null;
  };
  readonly days: readonly DayRow[];
  readonly pendingPrescriptions: number;
}

/** Resumo para o profissional (apenas com vínculo ativo). */
export async function patientSummary(
  deps: CareDeps,
  professionalId: string,
  linkId: string,
  days: number,
): Promise<PatientSummary | null> {
  const link = await deps.db.careLink.findFirst({
    where: { id: linkId, professionalId, revokedAt: null },
    include: { patient: { select: { email: true } } },
  });
  if (!link) return null;
  const { state } = await readState(deps.state, link.patientId);
  const end = localDate(deps.now(), deps.timeZone);
  const start = localDate(new Date(deps.now().getTime() - (days - 1) * 86_400_000), deps.timeZone);
  const pending = await deps.db.prescription.count({ where: { linkId, decidedAt: null } });
  const p = state?.profile ?? {};
  const bmi = state ? bmiFor(p) : null;
  const target = state ? energyTargetFor(p) : null;
  return {
    patient: link.patient.email,
    profile: {
      weightKg: p.weightKg ?? null,
      heightCm: p.heightCm ?? null,
      ageYears: p.ageYears ?? null,
      sex: p.sex ?? null,
      bmi: bmi ? Math.round(bmi.bmi * 10) / 10 : null,
      bmiCategory: bmi?.category ?? null,
      energyTargetKcal: target?.kcal ?? null,
      energyTargetSource: target?.source ?? null,
    },
    days: state ? dayRows(state, start, end, buildCatalog(deps.baseFoods, state.recipes).byId) : [],
    pendingPrescriptions: pending,
  };
}

export type PrescribeResult = { ok: true; id: string } | { ok: false; error: string };

export async function prescribe(
  deps: CareDeps,
  professionalId: string,
  linkId: string,
  body: unknown,
): Promise<PrescribeResult> {
  const link = await activeLink(deps.db, professionalId, linkId);
  if (!link) return { ok: false, error: "Vínculo não encontrado ou revogado." };
  const parsed = prescriptionSchema.safeParse(body);
  if (!parsed.success) {
    const custom = parsed.error.issues.find((i) => i.message === API_ERRORS.prescriptionEmpty);
    return { ok: false, error: custom ? API_ERRORS.prescriptionEmpty : API_ERRORS.invalidData };
  }
  const unknownFood = parsed.data.combos
    .flatMap((c) => c.items)
    .find((i) => !deps.baseById.has(i.foodId));
  if (unknownFood) return { ok: false, error: "Alimento desconhecido na prescrição." };
  const sealed = seal(deps.keyring, link.patientId, JSON.stringify(parsed.data), "prescricao");
  const row = await deps.db.prescription.create({
    data: {
      linkId,
      keyVersion: sealed.keyVersion,
      iv: sealed.iv,
      authTag: sealed.authTag,
      ciphertext: sealed.ciphertext,
    },
  });
  return { ok: true, id: row.id };
}

export async function pendingPrescriptions(
  deps: CareDeps,
  patientId: string,
): Promise<ReceivedPrescription[]> {
  const rows = await deps.db.prescription.findMany({
    where: { decidedAt: null, link: { patientId, revokedAt: null } },
    include: { link: { include: { professional: { select: { email: true } } } } },
    orderBy: { createdAt: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    professional: r.link.professional.email,
    payload: JSON.parse(open(deps.keyring, patientId, r, "prescricao")) as PrescriptionPayload,
  }));
}

export async function decidePrescription(
  db: PrismaClient,
  patientId: string,
  id: string,
  accepted: boolean,
): Promise<boolean> {
  const { count } = await db.prescription.updateMany({
    where: { id, decidedAt: null, link: { patientId } },
    data: { decidedAt: new Date(), accepted },
  });
  return count === 1;
}
