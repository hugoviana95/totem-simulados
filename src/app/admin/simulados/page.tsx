import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AreaLogada } from "@/components/app-header";
import { Container } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { TabelaSimulados, type Linha } from "./tabela";
import { EnviarSimulado } from "./enviar";
import { catalogo } from "@/lib/catalogo";

export const metadata: Metadata = { title: "Gerenciar simulados · Administração" };



async function ListaSimulados() {
  await exigirAdmin();
  const db = criarClienteAdmin();
  if (!db) return <p className="text-sm text-muted">Falta a SUPABASE_SECRET_KEY no servidor.</p>;
  const [{ data: linhas }, { carreiras }] = await Promise.all([
    db
    .from("simulados")
    .select("id, titulo, publicado, gratis, fase, exemplo, atualizado_em, cargos(nome), concursos(orgao_curto, orgao_id)")
      .order("atualizado_em", { ascending: false, nullsFirst: false }),
    catalogo(),
  ]);
  const lista = (linhas ?? []) as unknown as Linha[];

  return <TabelaSimulados lista={lista} carreiras={carreiras} />;
}

async function Conteudo() {
  await exigirAdmin();
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Administração</span>
        <h1 className="text-[32px] font-bold tracking-tight">Gerenciar simulados</h1>
        <p className="text-sm text-muted">
          Suba um simulado novo (JSON), publique ou despublique os que já existem e libere acesso para alunos. Se o simulado já existir, ele é atualizado (nada é apagado).
        </p>
      </div>
      <EnviarSimulado />
      <h2 className="mt-4 text-xl font-semibold">Simulados no banco</h2>
      <p className="-mt-3 text-sm text-muted">Despublicar tira o simulado do site para todos, inclusive para quem já tem acesso, até você publicar de novo. Os acessos e as notas ficam guardados.</p>
      <Suspense fallback={<EsqueletoLista />}>
        <ListaSimulados />
      </Suspense>
    </>
  );
}

export default function SubirSimuladoPage() {
  return (
    <>
      <AreaLogada
        caminho={[
          { rotulo: "Meu painel", href: "/painel" },
          { rotulo: "Administração", href: "/admin" },
          { rotulo: "Gerenciar simulados" },
        ]}>
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </AreaLogada>
    </>
  );
}
