import Link from "next/link";
import { Suspense } from "react";
import { getUsuario } from "@/lib/auth";
import { MenuUsuario } from "./app-header";
import { EMAIL_CONTATO } from "@/lib/contato";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Container } from "./ui";

function BotaoEntrar() {
  return (
    <>
      <ThemeToggle />
      <Link href="/entrar" className="rounded-lg border border-line px-4 py-[11px] font-medium hover:bg-surface">
        Entrar
      </Link>
    </>
  );
}

/** Logado: menu lateral (o tema fica dentro dele). Sem login: tema + Entrar. */
async function EntrarOuMenu() {
  const usuario = await getUsuario();
  return usuario ? <MenuUsuario /> : <BotaoEntrar />;
}

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <Container className="flex flex-wrap items-center justify-between gap-4 py-4">
        <Logo />
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/#como" className="hidden px-3 py-2.5 text-muted hover:text-fg sm:inline">Como funciona</Link>
          <Link href="/#simulados" className="hidden px-3 py-2.5 text-muted hover:text-fg sm:inline">Simulados</Link>
          <Link href="/#precos" className="hidden px-3 py-2.5 text-muted hover:text-fg sm:inline">Preços</Link>
          <Suspense fallback={<BotaoEntrar />}>
            <EntrarOuMenu />
          </Suspense>
        </nav>
      </Container>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <Container className="flex flex-wrap justify-between gap-4 py-8 text-[13px] text-muted">
        <span className="flex flex-col gap-1">
          <span>Totem Simulados · simulados para concursos</span>
          <span>
            Dúvidas, sugestões ou problemas:{" "}
            <a href={`mailto:${EMAIL_CONTATO}`} className="font-medium text-accent-text hover:underline">
              {EMAIL_CONTATO}
            </a>
          </span>
        </span>
        <span className="flex flex-col gap-1 sm:items-end">
          <span className="flex gap-3">
            <a href="/termos" className="hover:text-fg hover:underline">Termos de uso</a>
            <a href="/privacidade" className="hover:text-fg hover:underline">Política de privacidade</a>
          </span>
          <span>Não afiliado às bancas nem aos órgãos dos concursos.</span>
        </span>
      </Container>
    </footer>
  );
}
