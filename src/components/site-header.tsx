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

/** Cabeçalho de quem não está logado: logo, tema e Entrar (sem link para "Todas as carreiras", pedido do Hugo). */
export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <Container className="flex flex-wrap items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-2">
          <Logo />
        </div>
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-2 text-sm">
          {/* No celular não cabe ao lado da logo: lá o link fica no rodapé. */}
          <Link href="/noticias" className="px-2 py-[11px] font-medium text-muted hover:text-fg max-sm:hidden">
            Cronograma
          </Link>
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
            <Link href="/noticias" className="hover:text-fg hover:underline">Cronograma</Link>
            <a href="/termos" className="hover:text-fg hover:underline">Termos de uso</a>
            <a href="/privacidade" className="hover:text-fg hover:underline">Política de privacidade</a>
          </span>
          {!semAviso && <span>Não afiliado às bancas nem aos órgãos dos concursos.</span>}
        </span>
      </Container>
    </footer>
  );
}
