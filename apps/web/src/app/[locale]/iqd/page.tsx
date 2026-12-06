import { Suspense } from "react";
import { IqdPanel } from "@/components/IqdPanel";
import { i18nFromParams, pageTitle } from "@/i18n/server";
import type { LocaleParams } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.iqd);

export default async function Page({ params }: LocaleParams) {
  const { t } = await i18nFromParams(params);
  return (
    <Suspense fallback={<p role="status">{t.common.loading}</p>}>
      <IqdPanel />
    </Suspense>
  );
}
