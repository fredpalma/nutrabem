"use client";

import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { LOCALES, LOCALE_NAMES, localePath, rememberLocale, splitLocale } from "@/i18n/config";
import type { Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";

/** Troca de idioma: mantém a página atual e guarda a escolha num cookie (sem dado pessoal). */
export function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const pathname = usePathname() ?? "/";
  const { path } = splitLocale(pathname);

  // Navegação completa pelo próprio link (troca o <html lang> e os textos do servidor),
  // levando junto ?data= e a âncora da página atual.
  const go = (event: MouseEvent<HTMLAnchorElement>, l: Locale) => {
    rememberLocale(l);
    event.currentTarget.search = window.location.search;
    event.currentTarget.hash = window.location.hash;
  };

  return (
    <nav aria-label={t.language.label} className="border-t border-stone-200 pt-4 text-sm">
      <span className="mr-2 text-stone-600">{t.language.label}:</span>
      <ul className="inline-flex flex-wrap gap-3">
        {LOCALES.map((l) => (
          <li key={l}>
            {l === locale ? (
              <span aria-current="true" lang={l} className="font-semibold text-brand-700">
                {LOCALE_NAMES[l]}
              </span>
            ) : (
              <a
                href={localePath(l, path)}
                hrefLang={l}
                lang={l}
                onClick={(e) => go(e, l)}
                className="text-brand-700 underline"
              >
                {LOCALE_NAMES[l]}
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
