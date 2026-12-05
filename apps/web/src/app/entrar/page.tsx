import type { Metadata } from "next";
import { AccountForm } from "@/components/AccountForm";

export const metadata: Metadata = { title: "Entrar" };

export default function EntrarPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Sua conta</h1>
      <p className="max-w-2xl text-stone-700">
        Com uma conta, seus registros ficam salvos (cifrados) e aparecem em qualquer dispositivo.
      </p>
      <AccountForm />
    </div>
  );
}
