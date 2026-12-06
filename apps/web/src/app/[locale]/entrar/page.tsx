import { AccountForm } from "@/components/AccountForm";
import { i18nFromParams, pageTitle } from "@/i18n/server";
import type { LocaleParams } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.signIn);

export default async function Page({ params }: LocaleParams) {
  const { t } = await i18nFromParams(params);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.account.pageTitle}</h1>
      <p className="max-w-2xl text-stone-700">{t.account.pageIntro}</p>
      <AccountForm />
    </div>
  );
}
