"use client";

import { useEffect, useRef } from "react";
import { useAppStore } from "@/application/store";
import type { AppState } from "@/application/types";
import type { Messages } from "@/i18n";
import { useI18n } from "@/i18n/I18nProvider";

function summary(s: AppState, m: Messages["conflict"]): string {
  const days = new Set(s.entries.map((e) => e.date)).size;
  const parts = [m.items(s.entries.length, days)];
  if (s.weights.length) parts.push(m.weights(s.weights.length));
  if (s.recipes.length) parts.push(m.recipes(s.recipes.length));
  return parts.join(", ");
}

/**
 * Conflito de sincronização: nunca mesclamos em silêncio. A pessoa vê um resumo das
 * duas versões e escolhe qual manter. Como todo alertdialog, recebe o foco ao aparecer
 * (senão o leitor de tela fica em silêncio) e o devolve a quem o tinha depois da escolha.
 */
export function ConflictBanner() {
  const { account, state, resolveConflict } = useAppStore();
  const { t } = useI18n();
  const m = t.conflict;
  const open = account.conflict !== null;
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
      else document.getElementById("conteudo")?.focus();
    };
  }, [open]);

  if (!account.conflict) return null;
  return (
    <section
      ref={ref}
      tabIndex={-1}
      role="alertdialog"
      aria-labelledby="conflito-titulo"
      aria-describedby="conflito-desc"
      className="mx-auto mt-4 max-w-5xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 sm:mx-6"
    >
      <h2 id="conflito-titulo" className="font-semibold">
        {m.title}
      </h2>
      <p id="conflito-desc" className="mt-1 text-sm">
        {m.body}
      </p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-md bg-white p-2">
          <dt className="font-semibold">
            {m.here}
            <span className="sr-only">: </span>
          </dt>
          <dd>
            {summary(state, m)}
            <span className="sr-only">. </span>
          </dd>
        </div>
        <div className="rounded-md bg-white p-2">
          <dt className="font-semibold">
            {m.account}
            <span className="sr-only">: </span>
          </dt>
          <dd>
            {summary(account.conflict.server, m)}
            <span className="sr-only">. </span>
          </dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => resolveConflict("este_dispositivo")}
          className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700"
        >
          {m.keepHere}
        </button>
        <button
          type="button"
          onClick={() => resolveConflict("servidor")}
          className="rounded-md border border-stone-400 bg-white px-4 py-2"
        >
          {m.keepAccount}
        </button>
      </div>
    </section>
  );
}
