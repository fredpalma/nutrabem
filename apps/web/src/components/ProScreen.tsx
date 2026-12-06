"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useAppStore } from "@/application/store";
import { api } from "@/infrastructure/api";
import { card, input, primary } from "./ui";
import { ScrollRegion } from "./ScrollRegion";
import { Link } from "@/i18n/Link";
import { useI18n } from "@/i18n/I18nProvider";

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

function usePro() {
  const { t, locale } = useI18n();
  return { t, m: t.pro, fmt: (iso: string) => new Date(iso).toLocaleDateString(locale) };
}

function Patients() {
  const { m, fmt } = usePro();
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
        {m.patients}
      </h2>
      <p className="text-sm text-stone-700">{m.patientsBody}</p>
      <button type="button" onClick={() => void newInvite()} className={primary}>
        {m.newInvite}
      </button>
      {invite ? (
        <p role="status" className="rounded-md bg-brand-50 p-3">
          {m.code} <strong className="font-mono text-lg tracking-widest">{invite.code}</strong> (
          {m.validUntil(fmt(invite.expiresAt))})
        </p>
      ) : null}
      {patients.length === 0 ? (
        <p className="text-sm text-stone-600">{m.noPatients}</p>
      ) : (
        <ul className="divide-y divide-stone-200">
          {patients.map((p) => (
            <li key={p.linkId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                {p.patient} <span className="text-sm text-stone-600">{m.since(fmt(p.since))}</span>
              </span>
              <Link
                href={`/pro/paciente?vinculo=${encodeURIComponent(p.linkId)}`}
                className="text-brand-700 underline"
              >
                {m.viewPatient}
                <span className="sr-only">: {p.patient}</span>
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

function Studies() {
  const { m } = usePro();
  const [studies, setStudies] = useState<StudyRow[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    protocolCode: "",
    termVersion: "1.0",
    termText: m.termTemplate,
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
    setMsg({ kind: "ok", text: m.studyCreated(r.data.inviteCode) });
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
        {m.studies}
      </h2>
      {studies.length > 0 ? (
        <ScrollRegion label={m.studiesRegion}>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{m.studiesCaption}</caption>
            <thead>
              <tr className="border-b border-stone-300">
                <th scope="col" className="py-1 pr-2">
                  {m.study}
                </th>
                <th scope="col" className="py-1 pr-2">
                  {m.invite}
                </th>
                <th scope="col" className="py-1 pr-2">
                  {m.active}
                </th>
                <th scope="col" className="py-1 pr-2">
                  {m.withdrawn}
                </th>
                <th scope="col" className="py-1">
                  {m.export}
                </th>
              </tr>
            </thead>
            <tbody>
              {studies.map((s) => (
                <tr key={s.id} className="border-b border-stone-100">
                  <td className="py-1 pr-2">
                    {s.title}
                    <span className="block text-xs text-stone-600">
                      {s.protocolCode ? `CAAE ${s.protocolCode} · ` : ""}
                      {m.termV(s.termVersion)}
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
                      {m.participantsFile}
                      <span className="sr-only"> {m.of(s.title)}</span>
                    </a>
                    <a
                      href={`/api/pro/estudos/${s.id}/exportar?arquivo=dias`}
                      className="text-brand-700 underline"
                    >
                      {m.daysFile}
                      <span className="sr-only"> {m.of(s.title)}</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      ) : null}
      <details className="rounded-md border border-stone-200 p-3">
        <summary className="cursor-pointer font-semibold">{m.createStudy}</summary>
        <form onSubmit={(e) => void create(e)} className="mt-3 space-y-3">
          <label className="block text-sm font-medium">
            {m.titleField}
            <input required minLength={3} {...field("title")} className={input} />
          </label>
          <label className="block text-sm font-medium">
            {m.description}
            <textarea rows={2} {...field("description")} className={input} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              {m.protocol}
              <input {...field("protocolCode")} className={input} />
            </label>
            <label className="block text-sm font-medium">
              {m.termVersion}
              <input required {...field("termVersion")} className={input} />
            </label>
          </div>
          <label className="block text-sm font-medium">
            {m.termText}
            <textarea required rows={10} {...field("termText")} className={input} />
          </label>
          <button type="submit" className={primary}>
            {m.createStudy}
          </button>
        </form>
      </details>
      <p
        role={msg?.kind === "erro" ? "alert" : "status"}
        className={`text-sm ${msg?.kind === "erro" ? "text-red-700" : "text-brand-700"}`}
      >
        {msg?.text ?? ""}
      </p>
      <p className="text-xs text-stone-600">{m.exportNote}</p>
    </section>
  );
}

export function ProScreen() {
  const { account, status } = useAppStore();
  const { t, m } = usePro();
  if (status !== "pronto") return <p role="status">{t.common.loading}</p>;
  if (!account.email || account.role === "USUARIO") {
    return (
      <p className={card}>
        {m.restricted}{" "}
        <Link href="/entrar" className="text-brand-700 underline">
          {t.sync.signIn}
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
        <span className="sr-only">{m.note} </span>
        {m.noAi}
      </p>
    </div>
  );
}
