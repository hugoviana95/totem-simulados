import Link from "next/link";
import { Suspense } from "react";
import { Caminho, type Passo } from "./caminho";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { BotaoEnviar } from "./botao-enviar";
import { Container } from "./ui";
import { MenuLateral } from "./menu-lateral";
import { getUsuario } from "@/lib/auth";
import { EMAIL_CONTATO } from "@/lib/contato";
import { sair } from "@/app/entrar/acoes";
import { FormSair } from "@/components/form-sair";

/** Menu lateral com as opções do usuário logado (lê a sessão). */
export async function MenuUsuario({ semEntrar = false }: { semEntrar?: boolean } = {}) {
  const usuario = await getUsuario();
  // Páginas públicas com este cabeçalho (o catálogo /simulados): quem não entrou vê o botão Entrar.
  if (!usuario)
    return semEntrar ? null : (
      <Link href="/entrar" className="rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:bg-line">
        Entrar
      </Link>
    );
  return (
    <MenuLateral
      nome={usuario.nome}
      email={usuario.email}
      admin={usuario.papel === "admin"}
      contato={EMAIL_CONTATO}
      tema={<ThemeToggle />}
      sair={
        <FormSair acao={sair}>
          <BotaoEnviar variante="fantasma" className="px-3 py-2.5">
            Sair
          </BotaoEnviar>
        </FormSair>
      }
    />
  );
}

/** Cabeçalho da área logada, com o caminho da página atual logo abaixo. */
export function AppHeader({ caminho }: { caminho?: Passo[] }) {
  return (
    <>
      <header className="border-b border-line">
        <Container className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-2">
            <Suspense fallback={<span className="h-11 w-11" />}>
              <MenuUsuario />
            </Suspense>
            <Logo href="/painel" />
          </div>
          <div className="flex items-center gap-1.5">
            {[
              ["/painel", "Painel"],
              ["/simulados", "Todas as carreiras"],
              ["/painel/desempenho", "Desempenho"],
            ].map(([href, rotulo]) => (
              <Link key={href} href={href} className="hidden rounded-lg px-4 py-[11px] text-sm font-medium text-fg hover:bg-line sm:block">
                {rotulo}
              </Link>
            ))}
          </div>
        </Container>
      </header>
      {caminho && <Caminho passos={caminho} />}
    </>
  );
}
