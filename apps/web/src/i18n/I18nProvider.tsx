"use client";

import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { DEFAULT_LOCALE } from "./config";
import type { Locale } from "./config";
import { makeI18n } from "./index";
import type { I18n } from "./index";

const I18nContext = createContext<I18n>(makeI18n(DEFAULT_LOCALE));

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => makeI18n(locale), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Textos, formatação e caminhos no idioma da página atual. */
export function useI18n(): I18n {
  return useContext(I18nContext);
}
