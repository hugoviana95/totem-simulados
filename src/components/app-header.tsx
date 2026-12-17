import Link from "next/link";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { Container } from "./ui";
import { ALUNO_EXEMPLO } from "@/lib/dados";

/** Cabeçalho da área logada. */
export function AppHeader() {
  return (
    <header className="border-b border-line">
      <Container className="flex flex-wrap items-center justify-between gap-4 py-4">
        <Logo href="/painel" />
        <div className="flex flex-wrap items-center gap-2.5">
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
          <Link href="/" className="px-2 py-2.5 text-sm text-muted hover:text-fg">Sair</Link>
        </div>
      </Container>
    </header>
  );
}
