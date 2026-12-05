import type { Metadata } from "next";
import { Suspense } from "react";
import { DiaryScreen } from "@/components/DiaryScreen";

export const metadata: Metadata = { title: "Diário" };

export default function DiarioPage() {
  return (
    <Suspense fallback={<p role="status">Carregando…</p>}>
      <DiaryScreen />
    </Suspense>
  );
}
