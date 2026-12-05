import Link from "next/link";

export default function Home() {
  return (
    <section className="mx-auto max-w-2xl space-y-6 py-8">
      <h1 className="text-3xl font-bold text-brand-900">Sua alimentação, com clareza</h1>
      <p className="text-lg text-stone-700">
        Registre o que você comeu em poucos toques e veja como sua dieta se aproxima das
        recomendações do <strong>Índice de Qualidade da Dieta Revisado (IQD-R)</strong>, com a
        explicação de cada alimento e de cada ponto.
      </p>
      <ul className="list-inside list-disc space-y-1 text-stone-700">
        <li>Combos de 1 clique para refeições habituais ou prescritas.</li>
        <li>Cálculo determinístico e auditável: nenhuma pontuação é feita por IA.</li>
        <li>Nesta versão, seus dados ficam só neste navegador.</li>
      </ul>
      <Link
        href="/diario"
        className="inline-block rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700"
      >
        Abrir meu diário
      </Link>
      <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        Composição dos alimentos: TACO 4ª edição (NEPA/UNICAMP, 2011). Medidas caseiras: POF
        2008-2009 (IBGE, 2011). Referências completas em Relatórios. A classificação de parte dos
        alimentos nos grupos do IQD está em revisão técnica e o NutraBem não substitui avaliação
        profissional.
      </p>
    </section>
  );
}
