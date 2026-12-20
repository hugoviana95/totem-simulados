import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { SiteFooter } from "@/components/site-header";
import { Cartao, Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { EMAIL_CONTATO } from "@/lib/contato";
import { formatarPreco } from "@/lib/dados";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { FormDados, FormEmail, FormSenha } from "./formularios";

export const metadata: Metadata = { title: "Minha conta" };

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <Cartao className="flex flex-col gap-5 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        {descricao && <p className="text-sm text-muted">{descricao}</p>}
      </div>
      {children}
    </Cartao>
  );
}

type Compra = { id: string; valor_centavos: number; pago_em: string | null; simulados: { id: string; titulo: string } | null };

async function Conteudo() {
  const usuario = await exigirUsuario("/conta");
  const supabase = await criarClienteServidor();
  const [{ data: perfil }, { data: auth }, { data: pedidos }] = await Promise.all([
    supabase.from("perfis").select("nome, whatsapp, aceita_avisos").eq("id", usuario.id).maybeSingle(),
    supabase.auth.getUser(),
    supabase
      .from("pedidos")
      .select("id, valor_centavos, pago_em, simulados(id, titulo)")
      .eq("usuario_id", usuario.id)
      .eq("status", "pago")
      .order("pago_em", { ascending: false }),
  ]);
  const compras = (pedidos ?? []) as unknown as Compra[];
  const provedores = (auth.user?.app_metadata?.providers as string[] | undefined) ?? [];
  const comGoogle = provedores.includes("google");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[32px] font-bold tracking-tight">Minha conta</h1>
        <p className="text-muted">Seus dados de cadastro, acesso e compras.</p>
      </div>

      <Secao titulo="Dados pessoais">
        <FormDados nome={perfil?.nome ?? usuario.nome} whatsapp={perfil?.whatsapp ?? ""} avisos={perfil?.aceita_avisos ?? true} />
      </Secao>

      <Secao titulo="E-mail" descricao={comGoogle ? "Você entra com o Google. Se trocar o e-mail aqui, passe a entrar com o e-mail novo e senha." : undefined}>
        <FormEmail email={usuario.email} />
      </Secao>

      <Secao
        titulo="Senha"
        descricao={comGoogle ? "Você entra com o Google. Se quiser, crie uma senha para entrar também com e-mail." : undefined}
      >
        <FormSenha />
      </Secao>

      <Secao titulo="Minhas compras">
        {compras.length === 0 ? (
          <p className="text-sm text-muted">Você ainda não comprou nenhum simulado.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {compras.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span className="flex flex-col">
                  {c.simulados ? (
                    <Link href={`/simulados/${c.simulados.id}`} className="font-medium hover:underline">
                      {c.simulados.titulo}
                    </Link>
                  ) : (
                    <span className="font-medium">Simulado</span>
                  )}
                  <span className="text-muted tabular-nums">
                    {c.pago_em ? new Date(c.pago_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : ""}
                  </span>
                </span>
                <span className="tabular-nums">{formatarPreco(c.valor_centavos / 100)}</span>
              </li>
            ))}
          </ul>
        )}
      </Secao>

      <Secao titulo="Excluir conta">
        <p className="text-sm text-muted">
          Para excluir sua conta e seus dados, escreva para{" "}
          <a href={`mailto:${EMAIL_CONTATO}?subject=Excluir%20minha%20conta`} className="font-medium text-fg underline">
            {EMAIL_CONTATO}
          </a>{" "}
          a partir do e-mail cadastrado. Respondemos em até 15 dias, como diz a{" "}
          <Link href="/privacidade" className="underline">
            Política de privacidade
          </Link>
          .
        </p>
      </Secao>
    </div>
  );
}

export default function ContaPage() {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Minha conta" }]} />
      <main>
        <Container className="py-10">
          <div className="mx-auto max-w-[720px]">
            <Suspense fallback={<p className="text-sm text-muted">Carregando...</p>}>
              <Conteudo />
            </Suspense>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
