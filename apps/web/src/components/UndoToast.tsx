"use client";

import { useAppStore } from "@/application/store";
import { useI18n } from "@/i18n/I18nProvider";

/** Região viva (aria-live) com ação de desfazer: erros são reversíveis, sem culpa. */
export function UndoToast() {
  const { undo } = useAppStore();
  const { t } = useI18n();
  return (
    <div
      aria-live="polite"
      className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 print:hidden"
    >
      {undo && (
        <div
          role="status"
          className="flex items-center gap-4 rounded-lg bg-stone-900 px-4 py-3 text-sm text-white shadow-lg"
        >
          <span>{undo.label}</span>
          <button
            type="button"
            onClick={undo.run}
            className="font-semibold text-brand-100 underline"
          >
            {t.undo.undo}
          </button>
          <button
            type="button"
            onClick={undo.dismiss}
            aria-label={t.undo.close}
            className="text-stone-300"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
