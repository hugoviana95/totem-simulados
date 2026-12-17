import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "./logo";
import { BuscaGlobal } from "./busca-global";
import { NavSecundaria } from "./nav-secundaria";
import { ThemeToggle } from "./theme-toggle";
import { Container } from "./ui";
import { ALUNO_EXEMPLO } from "@/lib/dados";
import { getUsuario } from "@/lib/auth";
import { sair } from "@/app/entrar/acoes";

/** Nome do usuário logado e atalho para a administração (lê a sessão). */
async function MenuUsuario() {
  const usuario = await getUsuario();
  if (!usuario) return null;
  return (
    <>
      {usuario.papel === "admin" && (
        <Link href="/admin" className="rounded-lg border border-line px-3 py-2.5 text-[13px] font-medium text-accent-text hover:bg-surface">
          Admin
        </Link>
      )}
      <span className="hidden px-1 text-sm text-muted sm:inline">{usuario.nome || usuario.email}</span>
    </>
  );
}

const NAV_ALUNO = [
  { href: "/painel", rotulo: "Meu painel" },
  { href: "/concursos", rotulo: "Concursos" },
  { href: "/comprar", rotulo: "Créditos" },
];

/** Cabeçalho da área logada. */
export function AppHeader() {
  return (
    <header className="border-b border-line">
      <Container className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-4 pb-1">
        <Logo href="/painel" />
        <BuscaGlobal className="order-last w-full lg:order-none lg:w-auto lg:max-w-[360px] lg:flex-1" />
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <Suspense fallback={null}>
            <MenuUsuario />
          </Suspense>
          <span className="rounded-lg border border-line px-3 py-2.5 font-mono text-[13px]">
            {ALUNO_EXEMPLO.creditos} créditos
          </span>
          <Link
            href="/comprar"
            className="rounded-lg bg-accent px-4 py-[11px] text-sm font-semibold text-ink hover:brightness-110"
          >
            Comprar com Pix
          </Link>
          <ThemeToggle />
          <form action={sair}>
            <button type="submit" className="cursor-pointer px-2 py-2.5 text-sm text-muted hover:text-fg">Sair</button>
          </form>
        </div>
      </Container>
      <Container>
        <NavSecundaria itens={NAV_ALUNO} />
      </Container>
    </header>
  );
}
