"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

type Item = { href: string; rotulo: string };

const PRINCIPAIS: Item[] = [
  { href: "/painel", rotulo: "Meu painel" },
  { href: "/simulados", rotulo: "Todas as carreiras" },
  { href: "/conta", rotulo: "Minha conta" },
];
const AJUDA: Item[] = [
  { href: "/termos", rotulo: "Termos de uso" },
  { href: "/privacidade", rotulo: "Política de privacidade" },
];

/** Menu lateral da área logada: abre pelo botão de três linhas e desliza da esquerda. */
export function MenuLateral({
  nome,
  email,
  admin,
  contato,
  tema,
  sair,
  aoNavegar,
}: {
  nome: string;
  email: string;
  admin: boolean;
  contato: string;
  tema: ReactNode;
  sair: ReactNode;
  /** Na prova, sair da página descarta a tentativa: a prova confirma antes de navegar. */
  aoNavegar?: (e: MouseEvent, href: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const caminho = usePathname();

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("keydown", esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = overflow;
    };
  }, [aberto]);

  const itens = admin ? [...PRINCIPAIS, { href: "/admin", rotulo: "Administração" }] : PRINCIPAIS;
  const ativo = (href: string) => caminho === href || caminho.startsWith(href + "/");

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Abrir menu"
        aria-expanded={aberto}
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fg hover:bg-line"
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <div
        className={`fixed inset-0 z-50 bg-black/50 transition-opacity ${aberto ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setAberto(false)}
        aria-hidden="true"
      />
      <nav
        aria-label="Menu"
        aria-hidden={!aberto}
        inert={!aberto}
        className={`fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[85vw] flex-col border-r border-line bg-surface transition-transform ${aberto ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line p-5">
          <div className="min-w-0">
            <p className="truncate font-medium">{nome || "Minha conta"}</p>
            <p className="truncate text-sm text-muted">{email}</p>
          </div>
          <button
            type="button"
            onClick={() => setAberto(false)}
            aria-label="Fechar menu"
            className="-m-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-line hover:text-fg"
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {itens.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={ativo(i.href) ? "page" : undefined}
              onClick={(e) => {
                setAberto(false);
                aoNavegar?.(e, i.href);
              }}
              className={`rounded-lg px-3 py-2.5 text-base hover:bg-line ${ativo(i.href) ? "bg-line font-medium text-fg" : "text-fg"}`}
            >
              {i.rotulo}
            </Link>
          ))}

          <p className="mt-5 px-3 pb-1 text-xs font-medium uppercase tracking-wide text-muted">Ajuda</p>
          <a href={`mailto:${contato}`} className="rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-line hover:text-fg">
            Fale com a gente
          </a>
          {AJUDA.map((i) => (
            <Link key={i.href} href={i.href} onClick={(e) => {
                setAberto(false);
                aoNavegar?.(e, i.href);
              }} className="rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-line hover:text-fg">
              {i.rotulo}
            </Link>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line p-4">
          <div className="flex items-center gap-2.5 text-sm text-muted">
            {tema}
            Tema
          </div>
          {sair}
        </div>
      </nav>
    </>
  );
}
