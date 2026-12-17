import Link from "next/link";
import { BuscaGlobal } from "./busca-global";
import { Logo } from "./logo";
import { NavSecundaria } from "./nav-secundaria";
import { ThemeToggle } from "./theme-toggle";
import { Container } from "./ui";

const NAV_PUBLICA = [
  { href: "/concursos", rotulo: "Concursos" },
  { href: "/#como", rotulo: "Como funciona" },
  { href: "/#precos", rotulo: "Preços" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <Container className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-4 pb-1">
        <Logo />
        <BuscaGlobal className="order-last w-full sm:order-none sm:w-auto sm:max-w-[420px] sm:flex-1" />
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/entrar" className="rounded-lg px-3 py-[11px] text-sm font-medium hover:bg-surface">
            Entrar
          </Link>
          <Link
            href="/entrar?cadastro=1"
            className="rounded-lg bg-accent px-4 py-[11px] text-sm font-semibold text-ink hover:brightness-110"
          >
            Criar conta grátis
          </Link>
        </div>
      </Container>
      <Container>
        <NavSecundaria itens={NAV_PUBLICA} />
      </Container>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <Container className="flex flex-wrap justify-between gap-4 py-8 text-[13px] text-muted">
        <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-2">
          <span>Totem · simulados para concursos policiais</span>
          <Link href="/concursos" className="hover:text-fg">Concursos</Link>
          <Link href="/#precos" className="hover:text-fg">Preços</Link>
        </nav>
        <span>Não afiliado às bancas nem aos órgãos dos concursos.</span>
      </Container>
    </footer>
  );
}
