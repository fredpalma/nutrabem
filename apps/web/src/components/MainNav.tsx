"use client";

import { usePathname } from "next/navigation";
import { useAppStore } from "@/application/store";
import { SyncIndicator } from "./SyncIndicator";
import { splitLocale } from "@/i18n/config";
import { Link } from "@/i18n/Link";
import { useI18n } from "@/i18n/I18nProvider";

const LINKS = [
  { href: "/diario", key: "diary" },
  { href: "/iqd", key: "iqd" },
  { href: "/historico", key: "history" },
  { href: "/receitas", key: "recipes" },
  { href: "/combos", key: "combos" },
  { href: "/relatorios", key: "reports" },
  { href: "/perfil", key: "profile" },
  { href: "/privacidade", key: "privacy" },
] as const;

export function MainNav() {
  const { path } = splitLocale(usePathname() ?? "/");
  const { account } = useAppStore();
  const { t } = useI18n();
  const links =
    account.email && account.role !== "USUARIO"
      ? [...LINKS, { href: "/pro", key: "pro" } as const]
      : LINKS;
  return (
    <header className="border-b border-stone-200 bg-white print:hidden">
      <nav
        aria-label={t.nav.label}
        className="mx-auto flex max-w-5xl items-center gap-x-3 overflow-x-auto whitespace-nowrap px-4 py-3 sm:flex-wrap sm:px-6"
      >
        <Link href="/" className="mr-auto text-lg font-bold text-brand-700">
          NutraBem
        </Link>
        {links.map((l) => {
          const active = path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`rounded px-2 py-1 text-sm ${active ? "bg-brand-50 font-semibold text-brand-700" : "text-stone-700 hover:text-brand-700"}`}
            >
              {t.nav[l.key]}
            </Link>
          );
        })}
        <SyncIndicator />
      </nav>
    </header>
  );
}
