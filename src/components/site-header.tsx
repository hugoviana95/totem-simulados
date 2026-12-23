import Link from "next/link";
import { Suspense } from "react";
import { getUsuario } from "@/lib/auth";
import { EMAIL_CONTATO } from "@/lib/contato";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Container } from "./ui";

function BotaoEntrar() {
  return (
    <>
      <ThemeToggle />
      <Link href="/entrar" className="rounded-lg border border-botao-borda bg-botao px-4 py-[11px] font-medium hover:bg-botao-hover">
        Entrar
      </Link>
    </>
  );
}

/** Sem login: tema + Entrar à direita. Logado: tema + Meu painel (o menu da conta fica no painel lateral). */
async function EntrarOuNada() {
  const usuario = await getUsuario();
  if (!usuario) return <BotaoEntrar />;
  return (
    <>
      <ThemeToggle />
      <Link href="/painel" className="rounded-lg border border-botao-borda bg-botao px-4 py-[11px] font-medium hover:bg-botao-hover">
        Meu painel
      </Link>
    </>
  );
}

/** semCarreiras: tira o link "Todas as carreiras" (página inicial, que já tem a escolha do concurso). */
export function SiteHeader({ semCarreiras = false }: { semCarreiras?: boolean } = {}) {
  return (
    <header className="border-b border-line">
      <Container className="flex flex-wrap items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-2">
          <Logo />
        </div>
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-2 text-sm">
          {!semCarreiras && <Link href="/simulados" className="hidden px-3 py-2.5 text-muted hover:text-fg sm:inline">Todas as carreiras</Link>}
          <Suspense fallback={<BotaoEntrar />}>
            <EntrarOuNada />
          </Suspense>
        </nav>
      </Container>
    </header>
  );
}

/** semAviso: tira a linha "Não afiliado..." (a tela de login fica mais limpa). */
export function SiteFooter({ semAviso = false }: { semAviso?: boolean } = {}) {
  return (
    <footer className="mt-auto border-t border-line">
      <Container className="flex flex-wrap justify-between gap-4 py-8 text-sm text-muted">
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
          <span className="flex flex-wrap gap-x-3 gap-y-1 whitespace-nowrap">
            <Link href="/concursos" className="hover:text-fg hover:underline">Concursos</Link>
            <a href="/termos" className="hover:text-fg hover:underline">Termos de uso</a>
            <a href="/privacidade" className="hover:text-fg hover:underline">Política de privacidade</a>
          </span>
          {!semAviso && <span>Não afiliado às bancas nem aos órgãos dos concursos.</span>}
        </span>
      </Container>
    </footer>
  );
}
