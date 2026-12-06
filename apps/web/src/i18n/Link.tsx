"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { localePath } from "./config";
import { useI18n } from "./I18nProvider";

/** next/link que acrescenta o prefixo do idioma atual aos caminhos internos. */
export function Link({ href, ...rest }: ComponentProps<typeof NextLink> & { href: string }) {
  const { locale } = useI18n();
  return <NextLink href={localePath(locale, href)} {...rest} />;
}
