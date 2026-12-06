import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/PasswordResetForms";
import { i18nFromParams } from "@/i18n/server";
import type { LocaleParams } from "@/i18n/server";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await i18nFromParams(params);
  return { title: t.titles.newPassword, referrer: "no-referrer" };
}

export default async function Page({ params }: LocaleParams) {
  const { t } = await i18nFromParams(params);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.reset.newTitle}</h1>
      <Suspense fallback={<p role="status">{t.common.loading}</p>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
