import Link from "next/link";
import { Suspense } from "react";
import { Caminho, type Passo } from "./caminho";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { BotaoEnviar } from "./botao-enviar";
import { Container } from "./ui";
import { getUsuario } from "@/lib/auth";
import { sair } from "@/app/entrar/acoes";

/** Nome do usuário logado e atalho para a administração (lê a sessão). */
async function MenuUsuario() {
  const usuario = await getUsuario();
  if (!usuario) return null;
  return (
    <>
      {usuario.papel === "admin" && (
        <Link
          href="/admin"
          className="rounded-lg border border-line px-3 py-2.5 text-[13px] font-medium text-accent-text hover:bg-surface"
        >
          Admin
        </Link>
      )}
      <Link
        href="/conta"
        title="Minha conta"
        className="rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-line hover:text-fg"
      >
        <span className="hidden sm:inline">{usuario.nome || usuario.email}</span>
        <span className="sm:hidden">Conta</span>
      </Link>
    </>
  );
}

/** Cabeçalho da área logada, com o caminho da página atual logo abaixo. */
export function AppHeader({ caminho }: { caminho?: Passo[] }) {
  return (
    <>
      <header className="border-b border-line">
        <Container className="flex flex-wrap items-center justify-between gap-4 py-4">
          <Logo href="/painel" />
          <div className="flex flex-wrap items-center gap-2.5">
            <Suspense fallback={null}>
              <MenuUsuario />
            </Suspense>
            <Link
              href="/simulados"
              className="rounded-lg px-4 py-[11px] text-sm font-medium text-fg hover:bg-line"
            >
              Simulados
            </Link>
            <ThemeToggle />
            <form action={sair}>
              <BotaoEnviar variante="fantasma" className="px-2 py-2.5">
                Sair
              </BotaoEnviar>
            </form>
          </div>
        </Container>
      </header>
      {caminho && <Caminho passos={caminho} />}
    </>
  );
}
