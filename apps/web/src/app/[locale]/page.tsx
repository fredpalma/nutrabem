import { Link } from "@/i18n/Link";
import { i18nFromParams } from "@/i18n/server";
import type { LocaleParams } from "@/i18n/server";

export default async function Home({ params }: LocaleParams) {
  const { t } = await i18nFromParams(params);
  return (
    <section className="mx-auto max-w-2xl space-y-6 py-8">
      <h1 className="text-3xl font-bold text-brand-900">{t.home.title}</h1>
      <p className="text-lg text-stone-700">
        {t.home.intro1}
        <strong>{t.home.iqdName}</strong>
        {t.home.intro2}
      </p>
      <ul className="list-inside list-disc space-y-1 text-stone-700">
        {t.home.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <Link
        href="/diario"
        className="inline-block rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700"
      >
        {t.home.cta}
      </Link>
      <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        {t.home.sources}
      </p>
    </section>
  );
}
