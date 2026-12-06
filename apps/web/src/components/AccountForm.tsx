"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/application/store";
import { Link } from "@/i18n/Link";
import { useI18n } from "@/i18n/I18nProvider";

type Mode = "entrar" | "criar";

export function AccountForm() {
  const { transport, refreshAccount, account, status } = useAppStore();
  const router = useRouter();
  const { t, href } = useI18n();
  const m = t.account;
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const errorId = useId();

  if (status === "pronto" && !account.syncEnabled) {
    return (
      <p className="rounded-md border border-stone-200 bg-white p-4 text-stone-700">
        {m.localOnly}
      </p>
    );
  }
  if (account.email) {
    return (
      <p className="rounded-md border border-stone-200 bg-white p-4">
        {m.signedInAs} <strong>{account.email}</strong>.{" "}
        <Link href="/diario" className="text-brand-700 underline">
          {m.goToDiary}
        </Link>
      </p>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!transport || busy) return;
    if (mode === "criar" && !accepted) {
      setError(m.mustAgree);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const err =
        mode === "entrar"
          ? await transport.signIn(email.trim(), password)
          : await transport.signUp(email.trim(), password);
      if (err) {
        setError(t.authErrors[err]);
        return;
      }
      setPassword("");
      await refreshAccount();
      router.push(href("/diario"));
    } catch {
      setError(t.authErrors.OFFLINE);
    } finally {
      setBusy(false);
    }
  };

  const input =
    "mt-1 w-full rounded-md border border-stone-300 px-3 py-2 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30";

  return (
    <div className="max-w-md space-y-4">
      <div role="tablist" aria-label={m.tabs} className="flex gap-2">
        {(["entrar", "criar"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`rounded-md px-3 py-1.5 text-sm ${mode === m ? "bg-brand-600 font-semibold text-white" : "border border-stone-300"}`}
          >
            {m === "entrar" ? t.account.signIn : t.account.signUp}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => void submit(e)}
        noValidate
        aria-describedby={error ? errorId : undefined}
        className="space-y-3 rounded-xl border border-stone-200 bg-white p-4"
      >
        <label className="block text-sm font-medium">
          {m.email}
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={input}
          />
        </label>
        <label className="block text-sm font-medium">
          {mode === "criar" ? m.passwordNew : m.password}
          <input
            type="password"
            autoComplete={mode === "entrar" ? "current-password" : "new-password"}
            required
            minLength={mode === "criar" ? 10 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
          />
        </label>
        {mode === "criar" ? (
          <label className="flex items-start gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-1"
            />
            <span>
              {m.consentBefore}
              <Link href="/privacidade" className="text-brand-700 underline">
                {m.consentLink}
              </Link>
              .
            </span>
          </label>
        ) : null}
        <p id={errorId} role="alert" className="min-h-5 text-sm text-red-700">
          {error ?? ""}
        </p>
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {busy ? m.wait : mode === "entrar" ? m.signIn : m.signUp}
        </button>
      </form>
      {mode === "entrar" && account.passwordResetEnabled ? (
        <p className="text-sm">
          <Link href="/recuperar-senha" className="text-brand-700 underline">
            {m.forgot}
          </Link>
        </p>
      ) : null}
      <p className="text-sm text-stone-600">{m.optional}</p>
    </div>
  );
}
