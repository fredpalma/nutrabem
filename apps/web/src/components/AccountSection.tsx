"use client";

import { useState } from "react";
import { useAppStore } from "@/application/store";
import { downloadText } from "@/lib/download";
import { Link } from "@/i18n/Link";
import { useI18n } from "@/i18n/I18nProvider";

/** Conta: sair, exportar do servidor e excluir conta (LGPD art. 18, V e VI). */
export function AccountSection() {
  const { account, transport, signOut, deleteAccount } = useAppStore();
  const { t } = useI18n();
  const m = t.accountSection;
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);

  if (!account.syncEnabled) return null;

  if (!account.email) {
    return (
      <section id="conta" className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="text-lg font-semibold">{m.optionalTitle}</h2>
        <p className="text-sm text-stone-700">{m.optionalBody}</p>
        <Link
          href="/entrar"
          className="inline-block rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700"
        >
          {m.signInOrUp}
        </Link>
      </section>
    );
  }

  const exportServer = async () => {
    if (!transport) return;
    setBusy(true);
    setMsg(null);
    try {
      const json = await transport.exportAccount();
      downloadText(
        `${m.fileName}-${new Date().toISOString().slice(0, 10)}.json`,
        json,
        "application/json",
      );
    } catch {
      setMsg({ kind: "erro", text: m.exportError });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    setMsg(null);
    const error = await deleteAccount(password);
    setBusy(false);
    setPassword("");
    if (error) setMsg({ kind: "erro", text: t.authErrors[error] });
    else {
      setDeleting(false);
      setMsg({ kind: "ok", text: m.deleted });
    }
  };

  return (
    <section id="conta" className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
      <h2 className="text-lg font-semibold">{m.title}</h2>
      <p className="text-sm text-stone-700">
        {m.signedInAs} <strong>{account.email}</strong>. {m.encrypted}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void exportServer()}
          className="rounded-md border border-stone-400 px-4 py-2 disabled:opacity-60"
        >
          {m.exportButton}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void signOut()}
          className="rounded-md border border-stone-400 px-4 py-2 disabled:opacity-60"
        >
          {m.signOut}
        </button>
      </div>
      <div className="border-t border-stone-200 pt-3">
        <h3 className="font-semibold">{m.deleteTitle}</h3>
        <p className="text-sm text-stone-700">{m.deleteBody}</p>
        {!deleting ? (
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="mt-2 rounded-md border border-red-700 px-4 py-2 text-red-800"
          >
            {m.deleteButton}
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void confirmDelete();
            }}
            className="mt-2 flex flex-wrap items-end gap-2"
          >
            <label className="text-sm font-medium">
              {m.confirmPassword}
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block rounded-md border border-stone-300 px-3 py-2"
              />
            </label>
            <button
              type="submit"
              disabled={busy || !password}
              className="rounded-md bg-red-800 px-4 py-2 font-semibold text-white disabled:opacity-60"
            >
              {m.deleteConfirm}
            </button>
            <button type="button" onClick={() => setDeleting(false)} className="px-4 py-2">
              {t.common.cancel}
            </button>
          </form>
        )}
      </div>
      <p
        role={msg?.kind === "erro" ? "alert" : "status"}
        className={`text-sm ${msg?.kind === "erro" ? "text-red-700" : "text-brand-700"}`}
      >
        {msg?.text ?? ""}
      </p>
    </section>
  );
}
