"use client";

import { useState } from "react";
import Link from "next/link";
import { useAppStore } from "@/application/store";
import { downloadText } from "@/lib/download";

/** Conta: sair, exportar do servidor e excluir conta (LGPD art. 18, V e VI). */
export function AccountSection() {
  const { account, transport, signOut, deleteAccount } = useAppStore();
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);

  if (!account.syncEnabled) return null;

  if (!account.email) {
    return (
      <section id="conta" className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="text-lg font-semibold">Conta (opcional)</h2>
        <p className="text-sm text-stone-700">
          Crie uma conta para guardar seus registros cifrados e usá-los em outros dispositivos.
        </p>
        <Link
          href="/entrar"
          className="inline-block rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700"
        >
          Entrar ou criar conta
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
        `nutrabem-minha-conta-${new Date().toISOString().slice(0, 10)}.json`,
        json,
        "application/json",
      );
    } catch {
      setMsg({ kind: "erro", text: "Não foi possível exportar agora. Verifique a conexão." });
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
    if (error) setMsg({ kind: "erro", text: error });
    else {
      setDeleting(false);
      setMsg({ kind: "ok", text: "Sua conta e todos os dados guardados nela foram excluídos." });
    }
  };

  return (
    <section id="conta" className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
      <h2 className="text-lg font-semibold">Sua conta</h2>
      <p className="text-sm text-stone-700">
        Conectado como <strong>{account.email}</strong>. Seus registros são guardados cifrados
        (AES-256-GCM) no servidor; IP e navegador não são registrados.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void exportServer()}
          className="rounded-md border border-stone-400 px-4 py-2 disabled:opacity-60"
        >
          Baixar tudo da conta (JSON)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void signOut()}
          className="rounded-md border border-stone-400 px-4 py-2 disabled:opacity-60"
        >
          Sair (limpa este navegador)
        </button>
      </div>
      <div className="border-t border-stone-200 pt-3">
        <h3 className="font-semibold">Excluir conta</h3>
        <p className="text-sm text-stone-700">
          Remove a conta, os consentimentos e todos os registros do servidor e deste navegador. Não
          pode ser desfeito.
        </p>
        {!deleting ? (
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="mt-2 rounded-md border border-red-700 px-4 py-2 text-red-800"
          >
            Excluir minha conta…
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
              Confirme com sua senha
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
              Excluir definitivamente
            </button>
            <button type="button" onClick={() => setDeleting(false)} className="px-4 py-2">
              Cancelar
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
