import type { Metadata } from "next";
import { Suspense } from "react";
import { PatientScreen } from "@/components/PatientScreen";

export const metadata: Metadata = { title: "Paciente · Pro" };

export default function PacientePage() {
  return (
    <Suspense fallback={<p role="status">Carregando…</p>}>
      <PatientScreen />
    </Suspense>
  );
}
