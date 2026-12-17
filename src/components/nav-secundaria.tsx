"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type ItemNav = { href: string; rotulo: string };

/** Segunda linha do cabeçalho: atalhos para as áreas do site, com a atual marcada. */
export function NavSecundaria({ itens }: { itens: ItemNav[] }) {
  const caminho = usePathname();
  return (
    <nav aria-label="Seções" className="-mb-px flex gap-1 overflow-x-auto text-sm">
      {itens.map((i) => {
        const base = i.href.split("#")[0];
        const atual = base !== "/" && (caminho === base || caminho.startsWith(`${base}/`));
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={atual ? "page" : undefined}
            className={`border-b-2 px-3 py-3 whitespace-nowrap ${atual ? "border-accent font-medium text-fg" : "border-transparent text-muted hover:text-fg"}`}
          >
            {i.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
