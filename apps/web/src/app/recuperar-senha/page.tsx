import type { Metadata } from "next";
import { RequestResetForm } from "@/components/PasswordResetForms";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function RecuperarSenhaPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Recuperar senha</h1>
      <p className="max-w-2xl text-stone-700">
        Informe o e-mail da conta. Seus registros continuam salvos: trocar a senha não apaga nada.
      </p>
      <RequestResetForm />
    </div>
  );
}
