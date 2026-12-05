import type { ReactNode } from "react";

/**
 * Contêiner com rolagem horizontal (tabelas largas no celular). É focável e nomeado para
 * que quem usa teclado consiga rolar o conteúdo (WCAG 2.1.1; regra axe
 * scrollable-region-focusable).
 */
export function ScrollRegion({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- região rolável precisa de foco pelo teclado
      tabIndex={0}
      className={`overflow-x-auto rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${className}`}
    >
      {children}
    </div>
  );
}
