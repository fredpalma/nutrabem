"use client";

import { useState } from "react";
import { useAppStore } from "@/application/store";
import { AccountSection } from "./AccountSection";
import { SharingSection } from "./SharingSection";
import { useI18n } from "@/i18n/I18nProvider";

export function PrivacyScreen() {
  const { exportData, eraseAll, account } = useAppStore();
  const { t } = useI18n();
  const m = t.privacy;
  const synced = Boolean(account.email);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  const download = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${m.fileName}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">{m.title}</h1>
      <section className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="text-lg font-semibold">{m.whereTitle}</h2>
        <p className="text-sm text-stone-700">
          {synced ? (
            <>
              {m.syncedBefore}
              <strong>{m.syncedStrong}</strong>
              {m.syncedAfter}
            </>
          ) : (
            <>
              {m.localBefore}
              <strong>{m.localStrong}</strong>
              {m.localAfter}
            </>
          )}{" "}
          {m.sensitive}
        </p>
      </section>
      <AccountSection />
      <SharingSection />
      <section className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="text-lg font-semibold">{m.exportTitle}</h2>
        <button
          type="button"
          onClick={download}
          className="rounded-md bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700"
        >
          {m.exportButton}
        </button>
      </section>
      <section className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="text-lg font-semibold">{m.eraseTitle}</h2>
        <p className="text-sm text-stone-700">{synced ? m.eraseSynced : m.eraseLocal}</p>
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-md border border-stone-400 px-4 py-2"
          >
            {m.eraseButton}
          </button>
        ) : (
          <div role="group" aria-label={m.eraseConfirmGroup} className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                eraseAll();
                setConfirming(false);
                setDone(true);
              }}
              className="rounded-md bg-stone-900 px-4 py-2 text-white"
            >
              {m.eraseConfirm}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="px-4 py-2">
              {t.common.cancel}
            </button>
          </div>
        )}
        <p aria-live="polite" className="text-sm text-brand-700">
          {done ? (synced ? m.erasedSynced : m.erasedLocal) : ""}
        </p>
      </section>
    </div>
  );
}
