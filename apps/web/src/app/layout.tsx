import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppStoreProvider } from "@/application/store";
import { ConflictBanner } from "@/components/ConflictBanner";
import { MainNav } from "@/components/MainNav";
import { PrescriptionInbox } from "@/components/PrescriptionInbox";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { UndoToast } from "@/components/UndoToast";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "NutraBem", template: "%s · NutraBem" },
  description:
    "Diário alimentar e Índice de Qualidade da Dieta (IQD-R), com transparência e sem culpa.",
  applicationName: "NutraBem",
  appleWebApp: { capable: true, title: "NutraBem", statusBarStyle: "default" },
  icons: { apple: "/icones/icone-192.png" },
};

export const viewport: Viewport = { themeColor: "#1f7a4d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-stone-50 text-stone-900 antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2"
        >
          Pular para o conteúdo
        </a>
        <AppStoreProvider>
          <MainNav />
          <ConflictBanner />
          <PrescriptionInbox />
          <main id="conteudo" className="mx-auto w-full max-w-5xl px-4 pb-24 pt-4 sm:px-6">
            {children}
          </main>
          <UndoToast />
        </AppStoreProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
