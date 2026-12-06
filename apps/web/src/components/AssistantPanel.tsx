"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Suggestion } from "@/application/assistant";
import { addEntry } from "@/application/diary";
import { useAppStore } from "@/application/store";
import { MEALS } from "@/application/types";
import type { IsoDate, MealType } from "@/application/types";
import { api } from "@/infrastructure/api";
import { input, primary, secondary } from "./ui";

interface Row {
  readonly s: Suggestion;
  include: boolean;
  foodId: string;
  grams: string;
  meal: MealType;
}

/**
 * Assistente opcional: descreva a refeição em texto livre e revise a lista antes de salvar.
 * A IA só separa os itens; alimento, gramas e cálculo são decididos pela pessoa e pelo motor.
 */
export function AssistantPanel({ date }: { date: IsoDate }) {
  const { account, dispatch } = useAppStore();
  const [status, setStatus] = useState<{ enabled: boolean; consented: boolean } | null>(null);
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);

  useEffect(() => {
    if (!account.email) return;
    void api<{ enabled: boolean; consented: boolean }>("/api/assistente").then((r) => {
      if (r.ok) setStatus(r.data);
    });
  }, [account.email]);

  if (!account.email || !status?.enabled) return null;

  const setConsent = async (granted: boolean) => {
    const r = await api<{ consented: boolean }>("/api/assistente/consentimento", {
      method: "POST",
      body: { granted },
    });
    if (r.ok) setStatus({ ...status, consented: r.data.consented });
  };

  const interpret = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await api<{ suggestions: Suggestion[] }>("/api/assistente", {
      method: "POST",
      body: { text },
    });
    setBusy(false);
    if (!r.ok) return setMsg({ kind: "erro", text: r.error });
    if (r.data.suggestions.length === 0) {
      return setMsg({ kind: "erro", text: "Não encontrei alimentos no texto." });
    }
    setRows(
      r.data.suggestions.map((s) => ({
        s,
        include: s.candidatos.length > 0,
        foodId: s.candidatos[0]?.id ?? "",
        grams: s.gramas !== null ? String(s.gramas) : "",
        meal: s.refeicao ?? "ALMOCO",
      })),
    );
  };

  const update = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const ready = rows.filter((r) => r.include && r.foodId && Number(r.grams) > 0);
  const save = () => {
    dispatch(
      (s, deps) =>
        ready.reduce(
          (acc, r) =>
            addEntry(
              acc,
              {
                date,
                meal: r.meal,
                foodId: r.foodId,
                quantity: { unit: "g", amount: Number(r.grams) },
              },
              deps,
            ),
          s,
        ),
      `${ready.length} item(ns) adicionado(s) pelo assistente.`,
    );
    setRows([]);
    setText("");
    setMsg({ kind: "ok", text: `${ready.length} item(ns) adicionado(s).` });
  };

  return (
    <details className="rounded-xl border border-stone-200 bg-white p-4">
      <summary className="cursor-pointer font-semibold">
        Descrever a refeição em texto (assistente opcional)
      </summary>
      {!status.consented ? (
        <div className="mt-3 space-y-2 text-sm text-stone-700">
          <p>
            O assistente usa um modelo de IA da Anthropic (Claude), fora do Brasil, para separar os
            itens do que você escrever. Só o texto digitado é enviado: nada do seu perfil, histórico
            ou identidade. A IA não calcula calorias, porções nem IQD; você revisa tudo antes de
            salvar. Você pode desativar quando quiser.
          </p>
          <button type="button" onClick={() => void setConsent(true)} className={primary}>
            Concordo, ativar o assistente
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <form onSubmit={(e) => void interpret(e)} className="space-y-2">
            <label className="block text-sm font-medium">
              O que você comeu?
              <textarea
                rows={3}
                maxLength={1000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ex.: no almoço, 150 g de arroz, uma concha de feijão e salada de alface"
                className={input}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy || text.trim().length < 3} className={primary}>
                {busy ? "Interpretando…" : "Interpretar"}
              </button>
              <button type="button" onClick={() => void setConsent(false)} className={secondary}>
                Desativar assistente
              </button>
            </div>
          </form>
          {rows.length > 0 ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">
                Revise antes de salvar (marque, escolha o alimento e informe as gramas)
              </legend>
              {rows.map((r, i) => (
                <div
                  key={`${r.s.descricao}-${i}`}
                  className="grid gap-2 rounded-md border border-stone-200 p-2 text-sm sm:grid-cols-[auto_2fr_1fr_1fr]"
                >
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={r.include}
                      onChange={(e) => update(i, { include: e.target.checked })}
                    />
                    <span>
                      “{r.s.descricao}”{r.s.quantidadeTexto ? ` (${r.s.quantidadeTexto})` : ""}
                    </span>
                  </label>
                  <label>
                    <span className="sr-only">Alimento para {r.s.descricao}</span>
                    <select
                      value={r.foodId}
                      onChange={(e) => update(i, { foodId: e.target.value })}
                      className="w-full rounded-md border border-stone-300 px-2 py-1"
                    >
                      {r.s.candidatos.length === 0 ? (
                        <option value="">Nada encontrado</option>
                      ) : null}
                      {r.s.candidatos.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-1">
                    <span className="sr-only">Gramas de {r.s.descricao}</span>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      value={r.grams}
                      placeholder="g"
                      onChange={(e) => update(i, { grams: e.target.value })}
                      className="w-24 rounded-md border border-stone-300 px-2 py-1"
                    />
                    g
                  </label>
                  <label>
                    <span className="sr-only">Refeição de {r.s.descricao}</span>
                    <select
                      value={r.meal}
                      onChange={(e) => update(i, { meal: e.target.value as MealType })}
                      className="w-full rounded-md border border-stone-300 px-2 py-1"
                    >
                      {MEALS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ))}
              <button
                type="button"
                disabled={ready.length === 0}
                onClick={save}
                className={primary}
              >
                Adicionar {ready.length} item(ns) ao diário
              </button>
            </fieldset>
          ) : null}
        </div>
      )}
      <p
        role={msg?.kind === "erro" ? "alert" : "status"}
        className={`mt-2 text-sm ${msg?.kind === "erro" ? "text-red-700" : "text-brand-700"}`}
      >
        {msg?.text ?? ""}
      </p>
    </details>
  );
}
