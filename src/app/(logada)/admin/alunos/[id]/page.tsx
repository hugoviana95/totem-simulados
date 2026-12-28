import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EsqueletoLista } from "@/components/carregando";
import { Cartao, Container } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { FichaAluno, type Dados } from "./ficha-aluno";

export const metadata: Metadata = { title: "Aluno" };

async function Conteudo({ id }: { id: Promise<string> }) {
  const usuarioId = await id;
  await exigirAdmin(`/admin/alunos/${usuarioId}`);
  if (!/^[0-9a-f-]{36}$/i.test(usuarioId)) notFound();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("admin_aluno", { p_usuario: usuarioId });
  if (error) {
    console.error("admin_aluno", error);
    return (
      <Cartao className="p-5 text-sm text-muted">Não foi possível carregar os dados do aluno agora. Recarregue a página.</Cartao>
    );
  }
  if (!data) notFound();
  return <FichaAluno d={data as Dados} />;
}

export default function AlunoPage({ params }: PageProps<"/admin/alunos/[id]">) {
  const id = params.then((p) => p.id);
  return (
    <main>
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <Suspense fallback={<EsqueletoLista />}>
          <Conteudo id={id} />
        </Suspense>
      </Container>
    </main>
  );
}
