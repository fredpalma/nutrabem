import { RequestResetForm } from "@/components/PasswordResetForms";
import { i18nFromParams, pageTitle } from "@/i18n/server";
import type { LocaleParams } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.forgotPassword);

export default async function Page({ params }: LocaleParams) {
  const { t } = await i18nFromParams(params);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.reset.requestTitle}</h1>
      <p className="max-w-2xl text-stone-700">{t.reset.requestIntro}</p>
      <RequestResetForm />
    </div>
  );
}
