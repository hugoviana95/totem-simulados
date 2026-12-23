import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { SidebarInset, SidebarProvider } from "@/components/shadcn/sidebar";
import { BarraCelular, ItemSair, PainelLateral, TopoConteudo } from "./painel-lateral";
import { SiteFooter, SiteHeader } from "./site-header";
import { concursosDoAluno } from "@/lib/concurso-aluno";
import type { Passo } from "./caminho";
import { ThemeToggle } from "./theme-toggle";
import { BotaoEnviar } from "./botao-enviar";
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

async function PainelDados() {
  const usuario = await getUsuario();
  if (!usuario) return null;
  const { atual, lista } = await concursosDoAluno(usuario.id);
  return (
    <>
      <PainelLateral
        usuario={{ nome: usuario.nome, email: usuario.email, admin: usuario.papel === "admin" }}
        atual={atual}
        lista={lista}
        contato={EMAIL_CONTATO}
        sair={<ItemSair acao={sair} />}
      />
      <BarraCelular atual={atual} lista={lista} />
    </>
  );
}

/** Lugar do painel enquanto os dados do aluno chegam: o conteúdo já aparece na posição certa. */
function EsqueletoPainel({ aberto }: { aberto: boolean }) {
  return (
    <>
      <div aria-hidden="true" className={`hidden shrink-0 border-r border-line md:block ${aberto ? "w-[15.5rem]" : "w-14"}`} />
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-30 h-14 border-b border-line bg-bg md:hidden" />
    </>
  );
}

async function Provedor({ recolhido = false, children }: { recolhido?: boolean; children: ReactNode }) {
  const salvo = (await cookies()).get("sidebar_state")?.value;
  const aberto = recolhido ? false : salvo !== "false";
  return (
    <SidebarProvider defaultOpen={aberto}>
      <Suspense fallback={<EsqueletoPainel aberto={aberto} />}>
        <PainelDados />
      </Suspense>
      <SidebarInset className="min-w-0 bg-bg pt-14 md:pt-0">
        <TopoConteudo />
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

/**
 * Layout da área logada: o painel lateral fica montado e só o conteúdo troca ao navegar.
 * Usado no layout de app/(logada) (painel, conta, admin, comprar, começar).
 */
export function LayoutAreaLogada({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Provedor>{children}</Provedor>
    </Suspense>
  );
}

async function Moldura({ recolhido, children }: { recolhido: boolean; children: ReactNode }) {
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
  return <Provedor recolhido={recolhido}>{children}</Provedor>;
}

/** Mesma área logada para páginas fora de app/(logada) (/simulados, resultado, antes da prova). */
export function AreaLogada({ recolhido = false, children }: { caminho?: Passo[]; recolhido?: boolean; children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <Moldura recolhido={recolhido}>{children}</Moldura>
    </Suspense>
  );
}
