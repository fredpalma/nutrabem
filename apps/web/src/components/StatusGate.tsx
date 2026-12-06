"use client";

import type { ReactNode } from "react";
import { useAppStore } from "@/application/store";
import { useI18n } from "@/i18n/I18nProvider";

/** Estados claros de carregamento e erro de armazenamento. */
export function StatusGate({ children }: { children: ReactNode }) {
  const { status } = useAppStore();
  const { t } = useI18n();
  if (status === "carregando") {
    return (
      <p role="status" className="py-8 text-center text-stone-600">
        {t.status.loading}
      </p>
    );
  }
  if (status === "erro") {
    return (
      <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900">
        {t.status.storageError}
      </p>
    );
  }
  return <>{children}</>;
}
