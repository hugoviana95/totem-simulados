import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { SidebarInset, SidebarProvider } from "@/components/shadcn/sidebar";
import { BotaoPainel, ItemSair, PainelLateral, SeletorConcursoMenu } from "./painel-lateral";
import { SiteFooter, SiteHeader } from "./site-header";
import { concursosDoAluno } from "@/lib/concurso-aluno";
import type { Passo } from "./caminho";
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
      <Link href="/entrar" className="rounded-lg border border-botao-borda bg-botao px-4 py-2.5 text-sm font-medium hover:bg-botao-hover">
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

function Voltar({ caminho }: { caminho?: Passo[] }) {
  // Subpáginas (admin, resultado...): link para a página de cima. O painel e as páginas do menu não precisam.
  const anteriores = (caminho ?? []).slice(0, -1).filter((p) => p.href);
  const alvo = anteriores.at(-1);
  if (!alvo || (caminho ?? []).length < 3) return null;
  return (
    <Link href={alvo.href!} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm text-muted hover:bg-line hover:text-fg">
      <ArrowLeft aria-hidden="true" className="size-4" />
      Voltar
    </Link>
  );
}

async function Moldura({ caminho, recolhido, children }: { caminho?: Passo[]; recolhido: boolean; children: ReactNode }) {
  const usuario = await getUsuario();
  // Páginas abertas ao público com este layout (o catálogo /simulados): visitante vê o cabeçalho do site.
  if (!usuario)
    return (
      <>
        <SiteHeader />
        {children}
        <SiteFooter />
      </>
    );
  const [{ atual, lista }, biscoitos] = await Promise.all([concursosDoAluno(usuario.id), cookies()]);
  const salvo = biscoitos.get("sidebar_state")?.value;
  const aberto = recolhido ? false : salvo !== "false";
  const titulo = caminho && caminho.length === 1 ? caminho[0].rotulo : null;
  return (
    <SidebarProvider defaultOpen={aberto}>
      <PainelLateral
        usuario={{ nome: usuario.nome, email: usuario.email, admin: usuario.papel === "admin" }}
        atual={atual}
        lista={lista}
        contato={EMAIL_CONTATO}
        sair={<ItemSair acao={sair} />}
      />
      <SidebarInset className="min-w-0 bg-bg">
        {/* Celular: botão do menu e o concurso em largura total. */}
        <div className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-bg px-3 py-2 md:hidden">
          <BotaoPainel />
          <div className="min-w-0 flex-1">
            <SeletorConcursoMenu atual={atual} lista={lista} largo />
          </div>
        </div>
        <Container className="hidden items-center gap-2 pt-4 md:flex">
          <BotaoPainel />
          <Voltar caminho={caminho} />
          {titulo && <span className="text-sm font-medium text-muted">{titulo}</span>}
        </Container>
        <div className="md:hidden">
          {(caminho ?? []).length >= 3 && (
            <Container className="pt-3">
              <Voltar caminho={caminho} />
            </Container>
          )}
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

/**
 * Área logada: painel lateral (concurso no topo, navegação e conta) e o conteúdo da página ao lado.
 * O caminho só serve para o link "Voltar" das subpáginas e o título do painel.
 */
export function AreaLogada({ caminho, recolhido = false, children }: { caminho?: Passo[]; recolhido?: boolean; children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <Moldura caminho={caminho} recolhido={recolhido}>
        {children}
      </Moldura>
    </Suspense>
  );
}
