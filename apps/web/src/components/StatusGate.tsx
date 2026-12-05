"use client";

import type { ReactNode } from "react";
import { useAppStore } from "@/application/store";

/** Estados claros de carregamento e erro de armazenamento. */
export function StatusGate({ children }: { children: ReactNode }) {
  const { status } = useAppStore();
  if (status === "carregando") {
    return (
      <p role="status" className="py-8 text-center text-stone-600">
        Carregando seus registros…
      </p>
    );
  }
  if (status === "erro") {
    return (
      <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900">
        Não foi possível acessar o armazenamento deste navegador (modo privado ou espaço cheio?).
        Seus registros podem não ser salvos.
      </p>
    );
  }
  return <>{children}</>;
}
