import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isLocale,
  localePath,
  negotiateLocale,
} from "@/i18n/config";

/**
 * Roteamento de idioma. pt-BR fica sem prefixo (/diario é reescrito para /pt-BR/diario);
 * inglês e espanhol usam /en e /es. Na primeira visita sem prefixo, a escolha salva no
 * cookie ou o Accept-Language do navegador decidem para onde ir.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  // Já tem prefixo (inclusive /pt-BR, destino interno da reescrita abaixo): segue direto.
  if (isLocale(first)) return NextResponse.next();

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const preferred = isLocale(saved)
    ? saved
    : negotiateLocale(request.headers.get("accept-language"));
  if (preferred !== DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = localePath(preferred, pathname);
    return NextResponse.redirect(url, 307);
  }
  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Tudo, menos API, arquivos do Next, PWA e arquivos com extensão (ícones etc.).
  matcher: ["/((?!api/|_next/|sw\\.js|manifest\\.webmanifest|icones/|.*\\.[a-z0-9]+$).*)"],
};
