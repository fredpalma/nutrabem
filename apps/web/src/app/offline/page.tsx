import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Sem conexão" };

export default function OfflinePage() {
  return (
    <section aria-labelledby="titulo" className="space-y-3">
      <h1 id="titulo" className="text-2xl font-bold">
        Você está sem internet
      </h1>
      <p className="text-stone-700">
        Esta página ainda não foi aberta neste aparelho. O diário, o IQD e o histórico funcionam sem
        conexão, com os dados guardados no seu navegador. Quando a internet voltar, a conta (se você
        usar uma) sincroniza sozinha.
      </p>
      <p>
        <Link href="/diario" className="font-semibold text-brand-700 underline">
          Abrir o diário
        </Link>
      </p>
    </section>
  );
}
