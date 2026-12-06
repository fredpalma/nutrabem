import { Suspense } from "react";
import { PatientScreen } from "@/components/PatientScreen";
import { i18nFromParams, pageTitle } from "@/i18n/server";
import type { LocaleParams } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.patient);

export default async function Page({ params }: LocaleParams) {
  const { t } = await i18nFromParams(params);
  return (
    <Suspense fallback={<p role="status">{t.common.loading}</p>}>
      <PatientScreen />
    </Suspense>
  );
}
