import type { Metadata } from "next";
import { makeI18n, resolveLocale } from "./index";
import type { I18n, Messages } from "./index";

export type LocaleParams = { params: Promise<{ locale: string }> };

export async function i18nFromParams(params: LocaleParams["params"]): Promise<I18n> {
  return makeI18n(resolveLocale((await params).locale));
}

/** generateMetadata com o título traduzido da página. */
export function pageTitle(pick: (t: Messages) => string) {
  return async ({ params }: LocaleParams): Promise<Metadata> => {
    const { t } = await i18nFromParams(params);
    return { title: pick(t) };
  };
}
