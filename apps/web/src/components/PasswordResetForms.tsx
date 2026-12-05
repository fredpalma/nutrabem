"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAppStore } from "@/application/store";

const input =
  "mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30";
const button =
  "w-full rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-60";

/** Pede o link por e-mail. A resposta é a mesma exista ou não a conta (sem enumeração). */
export function RequestResetForm() {
  const { transport, account, status } = useAppStore();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === "pronto" && !account.passwordResetEnabled) {
    return (
      <p className="max-w-md rounded-md border border-stone-200 bg-white p-4 text-stone-700">
        A recuperação de senha por e-mail não está ativa neste servidor. Fale com quem administra o
        NutraBem.
      </p>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!transport || busy) return;
    setBusy(true);
    setError(null);
    try {
      const err = await transport.requestPasswordReset(email.trim());
      if (err) setError(err);
      else setSent(true);
    } catch {
      setError("Sem conexão com o servidor. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <p role="status" className="max-w-md rounded-md border border-brand-600/30 bg-brand-50 p-4">
        Se houver uma conta com este e-mail, enviamos um link para criar uma nova senha. Ele vale
        por 60 minutos. Confira também a caixa de spam.
      </p>
    );
  }

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="max-w-md space-y-3 rounded-xl border border-stone-200 bg-white p-4"
    >
      <label className="block text-sm font-medium">
        E-mail da conta
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={input}
        />
      </label>
      <p role="alert" className="min-h-5 text-sm text-red-700">
        {error ?? ""}
      </p>
      <button type="submit" disabled={busy || !email} className={button}>
        {busy ? "Enviando…" : "Enviar link"}
      </button>
    </form>
  );
}

/** Define a nova senha a partir do link recebido (token na URL). */
export function ResetPasswordForm() {
  const { transport } = useAppStore();
  const params = useSearchParams();
  const token = params.get("token");
  const invalid = params.get("error") === "INVALID_TOKEN" || !token;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (invalid) {
    return (
      <p role="alert" className="max-w-md rounded-md border border-amber-300 bg-amber-50 p-4">
        Este link expirou ou já foi usado.{" "}
        <Link href="/recuperar-senha" className="text-brand-700 underline">
          Peça um novo
        </Link>
        .
      </p>
    );
  }
  if (done) {
    return (
      <p role="status" className="max-w-md rounded-md border border-brand-600/30 bg-brand-50 p-4">
        Senha alterada. Por segurança, encerramos as sessões abertas.{" "}
        <Link href="/entrar" className="text-brand-700 underline">
          Entrar com a nova senha
        </Link>
        .
      </p>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!transport || busy) return;
    if (password.length < 10) return setError("A senha precisa ter ao menos 10 caracteres.");
    if (password !== confirm) return setError("As duas senhas não são iguais.");
    setBusy(true);
    setError(null);
    try {
      const err = await transport.resetPassword(token, password);
      if (err) setError(err);
      else setDone(true);
    } catch {
      setError("Sem conexão com o servidor. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void submit(e)}
      noValidate
      className="max-w-md space-y-3 rounded-xl border border-stone-200 bg-white p-4"
    >
      <label className="block text-sm font-medium">
        Nova senha (mínimo de 10 caracteres)
        <input
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={input}
        />
      </label>
      <label className="block text-sm font-medium">
        Repita a nova senha
        <input
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={input}
        />
      </label>
      <p role="alert" className="min-h-5 text-sm text-red-700">
        {error ?? ""}
      </p>
      <button type="submit" disabled={busy} className={button}>
        {busy ? "Salvando…" : "Salvar nova senha"}
      </button>
    </form>
  );
}
