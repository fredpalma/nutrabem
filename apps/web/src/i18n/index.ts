import { DEFAULT_LOCALE, isLocale, localePath } from "./config";
import type { Locale } from "./config";
import { en } from "./messages/en";
import { es } from "./messages/es";
import { ptBR } from "./messages/pt-BR";
import type { Messages } from "./messages/pt-BR";

export type { Messages };

const DICTIONARIES: Record<Locale, Messages> = { "pt-BR": ptBR, en, es };

export interface I18n {
  readonly locale: Locale;
  readonly t: Messages;
  /** Número no formato do idioma (vírgula ou ponto decimal). */
  fmt(n: number, decimals?: number): string;
  /** Data AAAA-MM-DD por extenso curto no idioma (sem fuso: é uma data local). */
  fmtDate(iso: string, options?: Intl.DateTimeFormatOptions): string;
  /** Caminho interno com o prefixo do idioma. */
  href(path: string): string;
}

export function makeI18n(locale: Locale): I18n {
  const t = DICTIONARIES[locale];
  const fmt = (n: number, decimals = 0) =>
    n.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return {
    locale,
    t,
    fmt,
    fmtDate(iso, options = { day: "2-digit", month: "2-digit", year: "numeric" }) {
      const [y, m, d] = iso.split("-").map(Number);
      if (!y || !m || !d) return iso;
      return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale, {
        ...options,
        timeZone: "UTC",
      });
    },
    href: (path) => localePath(locale, path),
  };
}

/** Idioma de um parâmetro de rota, com o padrão para valores desconhecidos. */
export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function messagesFor(locale: Locale): Messages {
  return DICTIONARIES[locale];
}
