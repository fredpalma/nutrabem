import { z } from "zod";
import type { PrismaClient } from "@nutrabem/db";
import { buildCatalog } from "@/application/catalog";
import { toCsv } from "@/application/reports";
import {
  dayRows,
  IQD_COMPONENT_IDS,
  NUTRIENT_COLUMNS,
  participantProfile,
} from "@/application/research";
import type { IsoDate } from "@/application/types";
import { IQD_ENGINE_VERSION, IQD_R_2011 } from "@nutrabem/core";
import type { Food } from "@nutrabem/core";
import { shortCode } from "./crypto";
import { readState } from "./state-service";
import type { StateDeps } from "./state-service";

export const studyInputSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).optional(),
  protocolCode: z.string().trim().max(60).optional(),
  termVersion: z.string().trim().min(1).max(40),
  termText: z.string().trim().min(50).max(50_000),
});
export type StudyInput = z.infer<typeof studyInputSchema>;

export interface ResearchDeps {
  readonly db: PrismaClient;
  readonly state: StateDeps;
  /** Base de composição (TACO); receitas de cada pessoa entram no catálogo dela. */
  readonly baseFoods: readonly Food[];
  readonly baseById: ReadonlyMap<string, Food>;
  readonly timeZone: string;
  readonly now: () => Date;
}

export function localDate(d: Date, timeZone: string): IsoDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(d);
}

export async function createStudy(db: PrismaClient, ownerId: string, input: StudyInput) {
  for (let i = 0; i < 5; i++) {
    try {
      return await db.study.create({
        data: {
          ownerId,
          title: input.title,
          description: input.description ?? null,
          protocolCode: input.protocolCode ?? null,
          termVersion: input.termVersion,
          termText: input.termText,
          inviteCode: shortCode(8),
        },
      });
    } catch (e) {
      if (i === 4) throw e; // colisão de código improvável: tenta de novo
    }
  }
  throw new Error("inalcançável");
}

export async function listOwnStudies(db: PrismaClient, ownerId: string, isAdmin: boolean) {
  const studies = await db.study.findMany({
    where: isAdmin ? {} : { ownerId },
    orderBy: { createdAt: "desc" },
    include: { participants: { select: { leftAt: true } } },
  });
  return studies.map((s) => ({
    id: s.id,
    title: s.title,
    protocolCode: s.protocolCode,
    termVersion: s.termVersion,
    inviteCode: s.inviteCode,
    createdAt: s.createdAt,
    closedAt: s.closedAt,
    activeParticipants: s.participants.filter((p) => !p.leftAt).length,
    withdrawn: s.participants.filter((p) => p.leftAt).length,
  }));
}

/** Informações públicas do estudo para quem tem o código (pessoa autenticada). */
export async function studyByInvite(db: PrismaClient, code: string) {
  const s = await db.study.findUnique({ where: { inviteCode: code.trim().toUpperCase() } });
  if (!s || s.closedAt) return null;
  return {
    id: s.id,
    title: s.title,
    description: s.description,
    protocolCode: s.protocolCode,
    termVersion: s.termVersion,
    termText: s.termText,
  };
}

export type JoinResult =
  { readonly ok: true; readonly code: string } | { readonly ok: false; readonly error: string };

/**
 * Entrada no estudo com consentimento específico (TCLE na versão exibida). `now` marca o
 * início da participação (dia 1 nas exportações); injetável para testes.
 */
export async function joinStudy(
  db: PrismaClient,
  userId: string,
  inviteCode: string,
  acceptedTermVersion: string,
  now: Date = new Date(),
): Promise<JoinResult> {
  const study = await studyByInvite(db, inviteCode);
  if (!study) return { ok: false, error: "Código de estudo inválido ou estudo encerrado." };
  if (study.termVersion !== acceptedTermVersion) {
    return { ok: false, error: "O termo foi atualizado. Leia a nova versão antes de aceitar." };
  }
  const existing = await db.studyParticipant.findUnique({
    where: { studyId_userId: { studyId: study.id, userId } },
  });
  if (existing && !existing.leftAt) return { ok: true, code: existing.code };
  return db.$transaction(async (tx) => {
    await tx.consent.create({
      data: { userId, purpose: "PESQUISA", termVersion: study.termVersion, studyId: study.id },
    });
    if (existing) {
      await tx.studyParticipant.update({
        where: { id: existing.id },
        data: { leftAt: null, joinedAt: now },
      });
      return { ok: true as const, code: existing.code };
    }
    const code = `P-${shortCode(6)}`;
    await tx.studyParticipant.create({ data: { studyId: study.id, userId, code, joinedAt: now } });
    return { ok: true as const, code };
  });
}

/** Retirada do consentimento: os dados deixam de entrar nas exportações. */
export async function leaveStudy(db: PrismaClient, userId: string, studyId: string) {
  const now = new Date();
  await db.$transaction([
    db.studyParticipant.updateMany({
      where: { studyId, userId, leftAt: null },
      data: { leftAt: now },
    }),
    db.consent.updateMany({
      where: { userId, studyId, purpose: "PESQUISA", revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
}

export async function myStudies(db: PrismaClient, userId: string) {
  const rows = await db.studyParticipant.findMany({
    where: { userId, leftAt: null },
    include: {
      study: { select: { id: true, title: true, protocolCode: true, termVersion: true } },
    },
    orderBy: { joinedAt: "desc" },
  });
  return rows.map((r) => ({
    studyId: r.study.id,
    title: r.study.title,
    protocolCode: r.study.protocolCode,
    termVersion: r.study.termVersion,
    participantCode: r.code,
    joinedAt: r.joinedAt,
  }));
}

export interface StudyExport {
  readonly participantsCsv: string;
  readonly daysCsv: string;
  readonly participants: number;
}

/**
 * Exportação pseudonimizada: só participantes ativos (quem retirou o consentimento sai),
 * só dias desde a entrada no estudo, e nenhum identificador direto.
 */
export async function exportStudy(deps: ResearchDeps, studyId: string): Promise<StudyExport> {
  const study = await deps.db.study.findUniqueOrThrow({
    where: { id: studyId },
    include: { participants: { where: { leftAt: null }, orderBy: { code: "asc" } } },
  });
  const end = localDate(study.closedAt ?? deps.now(), deps.timeZone);
  const meta = [IQD_ENGINE_VERSION, `${IQD_R_2011.id} v${IQD_R_2011.version}`] as const;

  const pHeader = ["codigo_participante", "entrada", "sexo", "faixa_etaria", "imc_classe"];
  const dHeader = [
    "codigo_participante",
    "data",
    "dia_estudo",
    "status",
    "itens",
    ...NUTRIENT_COLUMNS.map(([, col]) => col),
    "iqd_total",
    ...IQD_COMPONENT_IDS.map((id) => `iqd_${id}`),
    "versao_motor",
    "parametros",
  ];
  const pRows: (string | number | null)[][] = [];
  const dRows: (string | number | null)[][] = [];

  for (const p of study.participants) {
    const { state } = await readState(deps.state, p.userId);
    const start = localDate(p.joinedAt, deps.timeZone);
    if (!state) {
      pRows.push([p.code, start, null, null, null]);
      continue;
    }
    const prof = participantProfile(state);
    pRows.push([p.code, start, prof.sex, prof.ageBand, prof.bmiCategory]);
    for (const r of dayRows(state, start, end, buildCatalog(deps.baseFoods, state.recipes).byId)) {
      dRows.push([
        p.code,
        r.date,
        r.studyDay,
        r.status,
        r.items,
        ...NUTRIENT_COLUMNS.map(([k]) => r.nutrients?.[k] ?? null),
        r.iqdTotal,
        ...IQD_COMPONENT_IDS.map((id) => r.components?.[id] ?? null),
        ...meta,
      ]);
    }
  }
  return {
    participantsCsv: toCsv([pHeader, ...pRows]),
    daysCsv: toCsv([dHeader, ...dRows]),
    participants: study.participants.length,
  };
}
