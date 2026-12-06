"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useAppStore } from "@/application/store";
import { Link } from "@/i18n/Link";
import { useI18n } from "@/i18n/I18nProvider";

const input =
  "mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30";
const button =
  "w-full rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-60";

/** Pede o link por e-mail. A resposta é a mesma exista ou não a conta (sem enumeração). */
export function RequestResetForm() {
  const { transport, account, status } = useAppStore();
  const { t, href } = useI18n();
  const m = t.reset;
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === "pronto" && !account.passwordResetEnabled) {
    return (
      <p className="max-w-md rounded-md border border-stone-200 bg-white p-4 text-stone-700">
        {m.disabled}
      </p>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!transport || busy) return;
    setBusy(true);
    setError(null);
    try {
      const err = await transport.requestPasswordReset(email.trim(), href("/redefinir-senha"));
      if (err) setError(t.authErrors[err]);
      else setSent(true);
    } catch {
      setError(t.authErrors.OFFLINE);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <p role="status" className="max-w-md rounded-md border border-brand-600/30 bg-brand-50 p-4">
        {m.sent}
      </p>
    );
  }

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="max-w-md space-y-3 rounded-xl border border-stone-200 bg-white p-4"
    >
      <label className="block text-sm font-medium">
        {m.accountEmail}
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
        {busy ? m.sending : m.send}
      </button>
    </form>
  );
}

/** Define a nova senha a partir do link recebido (token na URL). */
export function ResetPasswordForm() {
  const { transport } = useAppStore();
  const { t } = useI18n();
  const m = t.reset;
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
        {m.expired}{" "}
        <Link href="/recuperar-senha" className="text-brand-700 underline">
          {m.askNew}
        </Link>
        .
      </p>
    );
  }
  if (done) {
    return (
      <p role="status" className="max-w-md rounded-md border border-brand-600/30 bg-brand-50 p-4">
        {m.done}{" "}
        <Link href="/entrar" className="text-brand-700 underline">
          {m.signInNew}
        </Link>
        .
      </p>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!transport || busy) return;
    if (password.length < 10) return setError(t.authErrors.PASSWORD_TOO_SHORT);
    if (password !== confirm) return setError(m.mismatch);
    setBusy(true);
    setError(null);
    try {
      const err = await transport.resetPassword(token, password);
      if (err) setError(t.authErrors[err]);
      else setDone(true);
    } catch {
      setError(t.authErrors.OFFLINE);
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
        {m.newPassword}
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
        {m.repeat}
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
        {busy ? m.saving : m.save}
      </button>
    </form>
  );
}
