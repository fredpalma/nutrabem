"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppStore } from "@/application/store";
import { SyncIndicator } from "./SyncIndicator";

const LINKS = [
  { href: "/diario", label: "Diário" },
  { href: "/iqd", label: "Qualidade da dieta" },
  { href: "/historico", label: "Histórico" },
  { href: "/receitas", label: "Receitas" },
  { href: "/combos", label: "Combos" },
  { href: "/relatorios", label: "Relatórios" },
  { href: "/perfil", label: "Perfil e metas" },
  { href: "/privacidade", label: "Meus dados" },
] as const;

export function MainNav() {
  const pathname = usePathname();
  const { account } = useAppStore();
  const links =
    account.email && account.role !== "USUARIO"
      ? [...LINKS, { href: "/pro", label: "Pro" } as const]
      : LINKS;
  return (
    <header className="border-b border-stone-200 bg-white print:hidden">
      <nav
        aria-label="Principal"
        className="mx-auto flex max-w-5xl items-center gap-x-3 overflow-x-auto whitespace-nowrap px-4 py-3 sm:flex-wrap sm:px-6"
      >
        <Link href="/" className="mr-auto text-lg font-bold text-brand-700">
          NutraBem
        </Link>
        {links.map((l) => {
          const active = pathname?.startsWith(l.href) ?? false;
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`rounded px-2 py-1 text-sm ${active ? "bg-brand-50 font-semibold text-brand-700" : "text-stone-700 hover:text-brand-700"}`}
            >
              {l.label}
            </Link>
          );
        })}
        <SyncIndicator />
      </nav>
    </header>
  );
}
