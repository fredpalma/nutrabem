"use client";

import Link from "next/link";
import { useAppStore } from "@/application/store";
import type { SyncStatus } from "@/application/store";

const LABELS: Record<SyncStatus, string> = {
  local: "Só neste navegador",
  sincronizando: "Sincronizando…",
  sincronizado: "Salvo na sua conta",
  offline: "Sem conexão: salvo aqui, enviaremos depois",
  conflito: "Escolha qual versão manter",
  erro: "Não foi possível sincronizar",
};

/** Indicador discreto do estado de sincronização (texto, não só cor). */
export function SyncIndicator() {
  const { account, status } = useAppStore();
  if (status !== "pronto" || !account.syncEnabled) return null;
  if (!account.email) {
    return (
      <Link
        href="/entrar"
        className="rounded-md border border-brand-600 px-2 py-1 text-sm font-semibold text-brand-700 hover:bg-brand-50"
      >
        Entrar
      </Link>
    );
  }
  const alert = account.sync === "conflito" || account.sync === "erro";
  return (
    <Link
      href="/privacidade#conta"
      className={`rounded px-2 py-1 text-xs ${alert ? "bg-amber-100 font-semibold text-amber-900" : "text-stone-600 hover:text-brand-700"}`}
    >
      <span aria-hidden="true">{alert ? "⚠ " : account.sync === "sincronizado" ? "✓ " : ""}</span>
      <span role="status">{LABELS[account.sync]}</span>
    </Link>
  );
}
