import { Link } from "@/i18n/Link";
import { i18nFromParams, pageTitle } from "@/i18n/server";
import type { LocaleParams } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.offline);

export default async function Page({ params }: LocaleParams) {
  const { t } = await i18nFromParams(params);
  return (
    <section aria-labelledby="titulo" className="space-y-3">
      <h1 id="titulo" className="text-2xl font-bold">
        {t.offline.title}
      </h1>
      <p className="text-stone-700">{t.offline.body}</p>
      <p>
        <Link href="/diario" className="font-semibold text-brand-700 underline">
          {t.offline.openDiary}
        </Link>
      </p>
    </section>
  );
}
