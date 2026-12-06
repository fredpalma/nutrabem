import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AppStoreProvider } from "@/application/store";
import { ConflictBanner } from "@/components/ConflictBanner";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MainNav } from "@/components/MainNav";
import { PrescriptionInbox } from "@/components/PrescriptionInbox";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { UndoToast } from "@/components/UndoToast";
import { LOCALES, isLocale } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";
import { i18nFromParams } from "@/i18n/server";
import type { LocaleParams } from "@/i18n/server";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { t } = await i18nFromParams(params);
  return {
    title: { default: "NutraBem", template: "%s · NutraBem" },
    description: t.meta.description,
    applicationName: "NutraBem",
    appleWebApp: { capable: true, title: "NutraBem", statusBarStyle: "default" },
    icons: { apple: "/icones/icone-192.png" },
  };
}

export const viewport: Viewport = { themeColor: "#1f7a4d", width: "device-width", initialScale: 1 };

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { t } = await i18nFromParams(params);
  return (
    <html lang={locale}>
      <body className="min-h-dvh bg-stone-50 text-stone-900 antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2"
        >
          {t.meta.skipLink}
        </a>
        <I18nProvider locale={locale}>
          <AppStoreProvider>
            <MainNav />
            <ConflictBanner />
            <PrescriptionInbox />
            <main
              id="conteudo"
              tabIndex={-1}
              className="mx-auto w-full max-w-5xl px-4 pb-24 pt-4 focus:outline-none sm:px-6"
            >
              {children}
            </main>
            <footer className="mx-auto w-full max-w-5xl px-4 pb-24 sm:px-6 print:hidden">
              <LanguageSwitcher />
            </footer>
            <UndoToast />
          </AppStoreProvider>
        </I18nProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
