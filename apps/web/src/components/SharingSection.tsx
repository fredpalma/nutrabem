"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useAppStore } from "@/application/store";
import { api } from "@/infrastructure/api";
import { card, input, primary, secondary } from "./ui";
import { useI18n } from "@/i18n/I18nProvider";

interface Professional {
  readonly linkId: string;
  readonly professional: string;
  readonly since: string;
}
interface MyStudy {
  readonly studyId: string;
  readonly title: string;
  readonly protocolCode: string | null;
  readonly participantCode: string;
}
interface StudyInfo {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly protocolCode: string | null;
  readonly termVersion: string;
  readonly termText: string;
}

/** Compartilhar com profissional e participar de pesquisas: sempre opt-in e revogável. */
export function SharingSection() {
  const { account } = useAppStore();
  const { t, locale } = useI18n();
  const m = t.sharing;
  const fmt = (iso: string) => new Date(iso).toLocaleDateString(locale);
  const [pros, setPros] = useState<Professional[]>([]);
  const [studies, setStudies] = useState<MyStudy[]>([]);
  const [proCode, setProCode] = useState("");
  const [studyCode, setStudyCode] = useState("");
  const [study, setStudy] = useState<StudyInfo | null>(null);
  const [agree, setAgree] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [p, s] = await Promise.all([
      api<{ professionals: Professional[] }>("/api/compartilhamento"),
      api<{ studies: MyStudy[] }>("/api/pesquisa"),
    ]);
    if (p.ok) setPros(p.data.professionals);
    if (s.ok) setStudies(s.data.studies);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial vinda do servidor
    if (account.email) void load();
  }, [account.email, load]);

  if (!account.email) return null;

  const run = async (fn: () => Promise<string | null>, ok: string) => {
    setBusy(true);
    setMsg(null);
    const error = await fn();
    setBusy(false);
    setMsg(error ? { kind: "erro", text: error } : { kind: "ok", text: ok });
    if (!error) await load();
  };

  const linkPro = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const r = await api("/api/compartilhamento", { method: "POST", body: { code: proCode } });
      if (r.ok) setProCode("");
      return r.ok ? null : r.error;
    }, m.linked);
  };

  const lookupStudy = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const r = await api<{ study: StudyInfo }>(
        `/api/pesquisa/convite/${encodeURIComponent(studyCode.trim())}`,
      );
      setAgree(false);
      setStudy(r.ok ? r.data.study : null);
      return r.ok ? null : r.error;
    }, m.readTerm);
  };

  const joinStudy = () =>
    void run(async () => {
      if (!study) return m.notLoaded;
      const r = await api<{ participantCode: string }>("/api/pesquisa", {
        method: "POST",
        body: { code: studyCode, termVersion: study.termVersion },
      });
      if (r.ok) {
        setStudy(null);
        setStudyCode("");
      }
      return r.ok ? null : r.error;
    }, m.joined);

  return (
    <>
      <section id="profissional" className={card}>
        <h2 className="text-lg font-semibold">{m.proTitle}</h2>
        <p className="text-sm text-stone-700">{m.proBody}</p>
        <form onSubmit={linkPro} className="flex flex-wrap items-end gap-2">
          <label className="text-sm font-medium">
            {m.proCode}
            <input
              value={proCode}
              onChange={(e) => setProCode(e.target.value)}
              autoComplete="off"
              className={`${input} uppercase`}
            />
          </label>
          <button type="submit" disabled={busy || proCode.trim().length < 6} className={primary}>
            {m.share}
          </button>
        </form>
        {pros.length > 0 ? (
          <ul className="divide-y divide-stone-200 text-sm">
            {pros.map((p) => (
              <li key={p.linkId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <strong>{p.professional}</strong> {m.since(fmt(p.since))}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  className={secondary}
                  onClick={() =>
                    void run(async () => {
                      const r = await api(`/api/compartilhamento/${p.linkId}`, {
                        method: "DELETE",
                      });
                      return r.ok ? null : r.error;
                    }, m.stopped)
                  }
                >
                  {m.stop}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section id="pesquisa" className={card}>
        <h2 className="text-lg font-semibold">{m.researchTitle}</h2>
        <p className="text-sm text-stone-700">{m.researchBody}</p>
        <form onSubmit={lookupStudy} className="flex flex-wrap items-end gap-2">
          <label className="text-sm font-medium">
            {m.studyCode}
            <input
              value={studyCode}
              onChange={(e) => setStudyCode(e.target.value)}
              autoComplete="off"
              className={`${input} uppercase`}
            />
          </label>
          <button
            type="submit"
            disabled={busy || studyCode.trim().length < 6}
            className={secondary}
          >
            {m.viewStudy}
          </button>
        </form>
        {study ? (
          <div className="space-y-2 rounded-md border border-stone-300 p-3">
            <h3 className="font-semibold">{study.title}</h3>
            {study.protocolCode ? (
              <p className="text-sm">{m.protocol(study.protocolCode)}</p>
            ) : null}
            {study.description ? <p className="text-sm">{study.description}</p> : null}
            <h4 className="text-sm font-semibold">{m.term(study.termVersion)}</h4>
            <div className="whitespace-pre-wrap rounded bg-stone-50 p-2 text-sm">
              {study.termText}
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-1"
              />
              {m.agree}
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!agree || busy}
                onClick={joinStudy}
                className={primary}
              >
                {m.join}
              </button>
              <button type="button" onClick={() => setStudy(null)} className={secondary}>
                {m.decline}
              </button>
            </div>
          </div>
        ) : null}
        {studies.length > 0 ? (
          <ul className="divide-y divide-stone-200 text-sm">
            {studies.map((s) => (
              <li
                key={s.studyId}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span>
                  <strong>{s.title}</strong> · {m.yourCode(s.participantCode)}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  className={secondary}
                  onClick={() =>
                    void run(async () => {
                      const r = await api(`/api/pesquisa/${s.studyId}`, { method: "DELETE" });
                      return r.ok ? null : r.error;
                    }, m.left)
                  }
                >
                  {m.leave}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      <p
        role={msg?.kind === "erro" ? "alert" : "status"}
        className={`text-sm ${msg?.kind === "erro" ? "text-red-700" : "text-brand-700"}`}
      >
        {msg?.text ?? ""}
      </p>
    </>
  );
}
