import type { Metadata } from "next";
import { Suspense } from "react";
import { IqdPanel } from "@/components/IqdPanel";

export const metadata: Metadata = { title: "Qualidade da dieta" };

export default function IqdPage() {
  return (
    <Suspense fallback={<p role="status">Carregando…</p>}>
      <IqdPanel />
    </Suspense>
  );
}
