"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useAppStore } from "@/application/store";
import { api } from "@/infrastructure/api";
import { card, input, primary } from "./ui";
import { ScrollRegion } from "./ScrollRegion";

interface Patient {
  readonly linkId: string;
  readonly patient: string;
  readonly since: string;
}
interface StudyRow {
  readonly id: string;
  readonly title: string;
  readonly protocolCode: string | null;
  readonly termVersion: string;
  readonly inviteCode: string;
  readonly activeParticipants: number;
  readonly withdrawn: number;
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

function Patients() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [invite, setInvite] = useState<{ code: string; expiresAt: string } | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const r = await api<{ patients: Patient[] }>("/api/pro/pacientes");
    if (r.ok) setPatients(r.data.patients);
    else setError(r.error);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial vinda do servidor
    void load();
  }, [load]);

  const newInvite = async () => {
    const r = await api<{ code: string; expiresAt: string }>("/api/pro/pacientes", {
      method: "POST",
    });
    if (r.ok) setInvite(r.data);
    else setError(r.error);
  };

  return (
    <section className={card} aria-labelledby="pacientes">
      <h2 id="pacientes" className="text-lg font-semibold">
        Pacientes
      </h2>
      <p className="text-sm text-stone-700">
        Gere um código e entregue ao paciente. Ele o informa em “Meus dados” e o vínculo é criado
        com o consentimento dele. Cada código vale uma vez, por 7 dias.
      </p>
      <button type="button" onClick={() => void newInvite()} className={primary}>
        Gerar código de vínculo
      </button>
      {invite ? (
        <p role="status" className="rounded-md bg-brand-50 p-3">
          Código: <strong className="font-mono text-lg tracking-widest">{invite.code}</strong>{" "}
          (válido até {fmt(invite.expiresAt)})
        </p>
      ) : null}
      {patients.length === 0 ? (
        <p className="text-sm text-stone-600">Nenhum paciente vinculado ainda.</p>
      ) : (
        <ul className="divide-y divide-stone-200">
          {patients.map((p) => (
            <li key={p.linkId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                {p.patient} <span className="text-sm text-stone-600">desde {fmt(p.since)}</span>
              </span>
              <Link
                href={`/pro/paciente?vinculo=${encodeURIComponent(p.linkId)}`}
                className="text-brand-700 underline"
              >
                Ver registros e prescrever
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p role="alert" className="text-sm text-red-700">
        {error}
      </p>
    </section>
  );
}

const TERM_TEMPLATE = `Você está sendo convidado(a) a participar da pesquisa "...", aprovada pelo Comitê de Ética em Pesquisa (CAAE ...).

Objetivo: ...
O que acontece se você participar: seus registros no NutraBem serão usados de forma pseudonimizada (sem nome nem e-mail): código de participante, sexo, faixa etária, classe de IMC e totais diários de energia, nutrientes e Índice de Qualidade da Dieta, a partir da data em que você aceitar.
Riscos e benefícios: ...
Sua participação é voluntária. Você pode desistir a qualquer momento em "Meus dados", sem qualquer prejuízo; a partir daí seus dados deixam de ser exportados.
Contato do pesquisador responsável: ...
Contato do CEP: ...`;

function Studies() {
  const [studies, setStudies] = useState<StudyRow[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    protocolCode: "",
    termVersion: "1.0",
    termText: TERM_TEMPLATE,
  });
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);

  const load = useCallback(async () => {
    const r = await api<{ studies: StudyRow[] }>("/api/pro/estudos");
    if (r.ok) setStudies(r.data.studies);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial vinda do servidor
    void load();
  }, [load]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    const body = {
      title: form.title,
      termVersion: form.termVersion,
      termText: form.termText,
      ...(form.description.trim() ? { description: form.description } : {}),
      ...(form.protocolCode.trim() ? { protocolCode: form.protocolCode } : {}),
    };
    const r = await api<{ inviteCode: string }>("/api/pro/estudos", { method: "POST", body });
    if (!r.ok) return setMsg({ kind: "erro", text: r.error });
    setMsg({ kind: "ok", text: `Estudo criado. Código de convite: ${r.data.inviteCode}` });
    setForm((f) => ({ ...f, title: "", description: "", protocolCode: "" }));
    await load();
  };

  const field = (k: keyof typeof form) => ({
    value: form[k],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  return (
    <section className={card} aria-labelledby="estudos">
      <h2 id="estudos" className="text-lg font-semibold">
        Estudos
      </h2>
      {studies.length > 0 ? (
        <ScrollRegion label="Tabela de estudos">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Seus estudos</caption>
            <thead>
              <tr className="border-b border-stone-300">
                <th scope="col" className="py-1 pr-2">
                  Estudo
                </th>
                <th scope="col" className="py-1 pr-2">
                  Convite
                </th>
                <th scope="col" className="py-1 pr-2">
                  Ativos
                </th>
                <th scope="col" className="py-1 pr-2">
                  Desistências
                </th>
                <th scope="col" className="py-1">
                  Exportar (CSV)
                </th>
              </tr>
            </thead>
            <tbody>
              {studies.map((s) => (
                <tr key={s.id} className="border-b border-stone-100">
                  <td className="py-1 pr-2">
                    {s.title}
                    <span className="block text-xs text-stone-600">
                      {s.protocolCode ? `CAAE ${s.protocolCode} · ` : ""}termo v{s.termVersion}
                    </span>
                  </td>
                  <td className="py-1 pr-2 font-mono">{s.inviteCode}</td>
                  <td className="py-1 pr-2">{s.activeParticipants}</td>
                  <td className="py-1 pr-2">{s.withdrawn}</td>
                  <td className="space-x-2 py-1">
                    <a
                      href={`/api/pro/estudos/${s.id}/exportar?arquivo=participantes`}
                      className="text-brand-700 underline"
                    >
                      participantes<span className="sr-only"> de {s.title}</span>
                    </a>
                    <a
                      href={`/api/pro/estudos/${s.id}/exportar?arquivo=dias`}
                      className="text-brand-700 underline"
                    >
                      dias<span className="sr-only"> de {s.title}</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      ) : null}
      <details className="rounded-md border border-stone-200 p-3">
        <summary className="cursor-pointer font-semibold">Criar estudo</summary>
        <form onSubmit={(e) => void create(e)} className="mt-3 space-y-3">
          <label className="block text-sm font-medium">
            Título
            <input required minLength={3} {...field("title")} className={input} />
          </label>
          <label className="block text-sm font-medium">
            Descrição para o participante
            <textarea rows={2} {...field("description")} className={input} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Protocolo CEP/CAAE
              <input {...field("protocolCode")} className={input} />
            </label>
            <label className="block text-sm font-medium">
              Versão do termo
              <input required {...field("termVersion")} className={input} />
            </label>
          </div>
          <label className="block text-sm font-medium">
            Termo de Consentimento Livre e Esclarecido (texto integral)
            <textarea required rows={10} {...field("termText")} className={input} />
          </label>
          <button type="submit" className={primary}>
            Criar estudo
          </button>
        </form>
      </details>
      <p
        role={msg?.kind === "erro" ? "alert" : "status"}
        className={`text-sm ${msg?.kind === "erro" ? "text-red-700" : "text-brand-700"}`}
      >
        {msg?.text ?? ""}
      </p>
      <p className="text-xs text-stone-600">
        As exportações trazem só o código do participante, sexo, faixa etária, classe de IMC e
        totais diários calculados pelo motor determinístico (com a versão do motor e dos
        parâmetros). Quem desiste sai das exportações.
      </p>
    </section>
  );
}

export function ProScreen() {
  const { account, status } = useAppStore();
  if (status !== "pronto") return <p role="status">Carregando…</p>;
  if (!account.email || account.role === "USUARIO") {
    return (
      <p className={card}>
        Área para profissionais e pesquisadores. Peça ao administrador para habilitar sua conta.{" "}
        <Link href="/entrar" className="text-brand-700 underline">
          Entrar
        </Link>
      </p>
    );
  }
  const pro = account.role === "PROFISSIONAL" || account.role === "ADMIN";
  const research = account.role === "PESQUISADOR" || account.role === "ADMIN";
  return (
    <div className="space-y-6">
      {pro ? <Patients /> : null}
      {research ? <Studies /> : null}
      <p className="text-sm text-stone-600">
        <span className="sr-only">Observação: </span>
        Os cálculos exibidos aqui vêm do mesmo motor determinístico do app; nada é calculado por IA.
      </p>
    </div>
  );
}
