import Link from "next/link";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Container } from "./ui";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <Container className="flex flex-wrap items-center justify-between gap-4 py-4">
        <Logo />
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/#como" className="hidden px-3 py-2.5 text-muted hover:text-fg sm:inline">Como funciona</Link>
          <Link href="/#simulados" className="hidden px-3 py-2.5 text-muted hover:text-fg sm:inline">Simulados</Link>
          <Link href="/#precos" className="hidden px-3 py-2.5 text-muted hover:text-fg sm:inline">Preços</Link>
          <ThemeToggle />
          <Link href="/entrar" className="rounded-lg border border-line px-4 py-[11px] font-medium hover:bg-surface">
            Entrar
          </Link>
        </nav>
      </Container>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <Container className="flex flex-wrap justify-between gap-4 py-8 text-[13px] text-muted">
        <span>Totem Simulados · simulados para concursos policiais</span>
        <span className="font-mono">Não afiliado às bancas nem aos órgãos dos concursos.</span>
      </Container>
    </footer>
  );
}
