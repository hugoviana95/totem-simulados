import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { BarraCelular, ItemSair, MolduraCliente, PainelLateral, SeletorTopo } from "./painel-lateral";
import { SiteFooter, SiteHeader } from "./site-header";
import { concursosDoAluno } from "@/lib/concurso-aluno";
import { ThemeToggle } from "./theme-toggle";
import { BotaoEnviar } from "./botao-enviar";
import { MenuLateral } from "./menu-lateral";
import { getUsuario } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";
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
  const db = await criarClienteServidor();
  const { data: pendentes } = await db.rpc("caderno_pendentes", { p_cargo: atual?.id ?? null }).maybeSingle();
  return (
    <>
      <PainelLateral
        revisoesHoje={(pendentes as { hoje: number } | null)?.hoje ?? 0}
        usuario={{ nome: usuario.nome, email: usuario.email, admin: usuario.papel === "admin" }}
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

async function SeletorDados({ usuarioId }: { usuarioId: string }) {
  const { atual, lista } = await concursosDoAluno(usuarioId);
  return <SeletorTopo atual={atual} lista={lista} />;
}

async function Moldura({ children }: { children: ReactNode }) {
  const [usuario, biscoitos] = await Promise.all([getUsuario(), cookies()]);
  const aberto = biscoitos.get("sidebar_state")?.value !== "false";
  return (
    <MolduraCliente
      aluno={Boolean(usuario)}
      aberto={aberto}
      lateral={
        usuario ? (
          <Suspense fallback={<EsqueletoPainel aberto={aberto} />}>
            <PainelDados />
          </Suspense>
        ) : null
      }
      topo={usuario ? null : <SiteHeader />}
      rodape={usuario ? null : <SiteFooter />}
      seletor={
        usuario ? (
          <Suspense fallback={null}>
            <SeletorDados usuarioId={usuario.id} />
          </Suspense>
        ) : null
      }
    >
      {children}
    </MolduraCliente>
  );
}

/**
 * Layout com o painel lateral: ele fica montado entre as páginas e só o conteúdo troca ao navegar.
 * Usado em app/(logada) e em app/simulados (quem não entrou vê o cabeçalho do site).
 */
export function LayoutAreaLogada({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Moldura>{children}</Moldura>
    </Suspense>
  );
}
