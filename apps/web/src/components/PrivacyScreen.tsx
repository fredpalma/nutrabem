"use client";

import { useState } from "react";
import { useAppStore } from "@/application/store";
import { AccountSection } from "./AccountSection";
import { SharingSection } from "./SharingSection";

export function PrivacyScreen() {
  const { exportData, eraseAll, account } = useAppStore();
  const synced = Boolean(account.email);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  const download = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nutrabem-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Meus dados</h1>
      <section className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="text-lg font-semibold">Onde seus dados ficam</h2>
        <p className="text-sm text-stone-700">
          {synced ? (
            <>
              Seus registros ficam neste navegador (para funcionar sem internet) e na sua conta,{" "}
              <strong>cifrados</strong> antes de chegar ao banco de dados.
            </>
          ) : (
            <>
              Sem conta, tudo o que você registra fica <strong>somente neste navegador</strong>.
              Nada é enviado a servidores.
            </>
          )}{" "}
          Dados alimentares e antropométricos são dados pessoais sensíveis (LGPD, art. 5º, II e art.
          11). O cálculo do IQD é sempre feito pelo motor determinístico, nunca por IA.
        </p>
      </section>
      <AccountSection />
      <SharingSection />
      <section className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="text-lg font-semibold">Exportar (portabilidade)</h2>
        <button
          type="button"
          onClick={download}
          className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700"
        >
          Baixar meus dados (JSON)
        </button>
      </section>
      <section className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="text-lg font-semibold">Apagar tudo</h2>
        <p className="text-sm text-stone-700">
          {synced
            ? "Remove diário, combos e perfil deste navegador e da sua conta (a conta continua existindo). Não pode ser desfeito."
            : "Remove diário, combos e perfil deste navegador. Não pode ser desfeito."}
        </p>
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-md border border-stone-400 px-4 py-2"
          >
            Apagar meus dados…
          </button>
        ) : (
          <div role="group" aria-label="Confirmar exclusão" className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                eraseAll();
                setConfirming(false);
                setDone(true);
              }}
              className="rounded-md bg-stone-900 px-4 py-2 text-white"
            >
              Sim, apagar definitivamente
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="px-4 py-2">
              Cancelar
            </button>
          </div>
        )}
        <p aria-live="polite" className="text-sm text-brand-700">
          {done
            ? synced
              ? "Seus registros foram apagados."
              : "Seus dados foram apagados deste navegador."
            : ""}
        </p>
      </section>
    </div>
  );
}
