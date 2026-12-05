import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/PasswordResetForms";

export const metadata: Metadata = { title: "Nova senha", referrer: "no-referrer" };

export default function RedefinirSenhaPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Criar nova senha</h1>
      <Suspense fallback={<p role="status">Carregando…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
