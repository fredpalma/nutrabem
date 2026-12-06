"use client";

import { useAppStore } from "@/application/store";
import { Link } from "@/i18n/Link";
import { useI18n } from "@/i18n/I18nProvider";

/** Indicador discreto do estado de sincronização (texto, não só cor). */
export function SyncIndicator() {
  const { account, status } = useAppStore();
  const { t } = useI18n();
  if (status !== "pronto" || !account.syncEnabled) return null;
  if (!account.email) {
    return (
      <Link
        href="/entrar"
        className="rounded-md border border-brand-600 px-2 py-1 text-sm font-semibold text-brand-700 hover:bg-brand-50"
      >
        {t.sync.signIn}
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
      <span role="status">{t.sync[account.sync]}</span>
    </Link>
  );
}
