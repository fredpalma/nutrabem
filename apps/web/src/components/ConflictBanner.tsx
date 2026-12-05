"use client";

import { useAppStore } from "@/application/store";
import type { AppState } from "@/application/types";

function summary(s: AppState): string {
  const days = new Set(s.entries.map((e) => e.date)).size;
  const parts = [
    `${s.entries.length} ${s.entries.length === 1 ? "item" : "itens"} em ${days} ${days === 1 ? "dia" : "dias"}`,
  ];
  if (s.weights.length) parts.push(`${s.weights.length} pesagens`);
  if (s.recipes.length) parts.push(`${s.recipes.length} receitas`);
  return parts.join(", ");
}

/**
 * Conflito de sincronização: nunca mesclamos em silêncio. A pessoa vê um resumo das
 * duas versões e escolhe qual manter.
 */
export function ConflictBanner() {
  const { account, state, resolveConflict } = useAppStore();
  if (!account.conflict) return null;
  return (
    <section
      role="alertdialog"
      aria-labelledby="conflito-titulo"
      aria-describedby="conflito-desc"
      className="mx-auto mt-4 max-w-5xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 sm:mx-6"
    >
      <h2 id="conflito-titulo" className="font-semibold">
        Seus registros mudaram em outro lugar
      </h2>
      <p id="conflito-desc" className="mt-1 text-sm">
        Este navegador tem alterações que não chegaram à sua conta, e a conta foi atualizada por
        outro dispositivo. Escolha qual versão manter; a outra será substituída.
      </p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-md bg-white p-2">
          <dt className="font-semibold">Neste navegador</dt>
          <dd>{summary(state)}</dd>
        </div>
        <div className="rounded-md bg-white p-2">
          <dt className="font-semibold">Na sua conta</dt>
          <dd>{summary(account.conflict.server)}</dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => resolveConflict("este_dispositivo")}
          className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700"
        >
          Manter a deste navegador
        </button>
        <button
          type="button"
          onClick={() => resolveConflict("servidor")}
          className="rounded-md border border-stone-400 bg-white px-4 py-2"
        >
          Manter a da conta
        </button>
      </div>
    </section>
  );
}
