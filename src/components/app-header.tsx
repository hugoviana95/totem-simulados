import Link from "next/link";
import { Suspense } from "react";
import { Caminho, type Passo } from "./caminho";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Container } from "./ui";
import { ALUNO_EXEMPLO } from "@/lib/dados";
import { getUsuario } from "@/lib/auth";
import { cliente, saldoCreditos } from "@/lib/banco";
import { sair } from "@/app/entrar/acoes";

/** Nome do usuário logado, saldo de créditos e atalho para a administração (lê a sessão). */
async function MenuUsuario() {
  const usuario = await getUsuario();
  const db = await cliente();
  const creditos = usuario && db ? await saldoCreditos(db, usuario.id) : ALUNO_EXEMPLO.creditos;
  const saldo = (
    <span className="rounded-lg border border-line px-3 py-2.5 font-mono text-[13px] tabular-nums">
      {creditos} {creditos === 1 ? "crédito" : "créditos"}
    </span>
  );
  if (!usuario) return saldo;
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
      <span className="hidden px-1 text-sm text-muted sm:inline">
        {usuario.nome || usuario.email}
      </span>
      {saldo}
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
            <Link href="/simulados" className="rounded-lg border border-line px-3 py-2.5 text-sm font-medium hover:bg-surface">
              Simulados
            </Link>
            <Link
              href="/comprar"
              className="rounded-lg bg-accent px-4 py-[11px] text-sm font-semibold text-ink hover:brightness-110"
            >
              Comprar com Pix
            </Link>
            <ThemeToggle />
            <form action={sair}>
              <button
                type="submit"
                className="cursor-pointer px-2 py-2.5 text-sm text-muted hover:text-fg"
              >
                Sair
              </button>
            </form>
          </div>
        </Container>
      </header>
      {caminho && <Caminho passos={caminho} />}
    </>
  );
}
