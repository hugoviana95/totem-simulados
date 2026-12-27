import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { cliente, resultadoDoBanco, simuladoDoBanco } from "@/lib/banco";
import { getQuestoes, getSimulado } from "@/lib/dados";
import { Resultado } from "./resultado";
import { QueroMais } from "./quero-mais";
import { CompartilharResultado } from "@/components/compartilhar-resultado";
import { dadosDoFim } from "@/lib/fim-simulado";
import { OfertaPacote } from "@/components/oferta-pacote";
import { pacoteDoCargo, terminouPacote } from "@/lib/pacotes";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Depois do resultado: oferta do pacote do concurso ou, para quem já fez o pacote todo, o pedido de simulado extra. */
async function Oferta({ db, usuarioId, simuladoId }: { db: SupabaseClient; usuarioId: string; simuladoId: string }) {
  const { data: sim } = await db.from("simulados").select("cargo_id").eq("id", simuladoId).maybeSingle();
  const cargo = sim?.cargo_id as string | null;
  if (!cargo) return null;
  const pacote = await pacoteDoCargo(cargo);
  if (!pacote) return null;
  if (await terminouPacote(usuarioId, pacote)) {
    const { data: ja } = await db.from("pedidos_mais_simulados").select("cargo_id").eq("usuario_id", usuarioId).eq("cargo_id", cargo).eq("fase", pacote.fase).maybeSingle();
    return <QueroMais cargo={cargo} fase={pacote.fase} jaPediu={!!ja} />;
  }
  return <OfertaPacote cargoId={cargo} titulo="Continue treinando" />;
}

export const metadata: Metadata = { title: "Resultado" };

async function Conteudo({ params }: { params: PageProps<"/simulados/[id]/resultado">["params"] }) {
  const { id } = await params;
  const doBanco = await simuladoDoBanco(id);

  if (!doBanco) {
    // Prévia: a correção roda no navegador com o gabarito do arquivo/exemplo.
    const simulado = getSimulado(id);
    if (!simulado || simulado.status === "em-breve") notFound();
    return (
      <>
        <Resultado simulado={simulado} questoes={getQuestoes(simulado)} />
      </>
    );
  }

  // Com banco: a correção já foi feita no servidor na entrega.
  const { simulado } = doBanco;
  const usuario = await exigirUsuario(`/simulados/${id}/resultado`);
  const db = (await cliente())!;
  const [resultado, { data: av }, fim] = await Promise.all([
    resultadoDoBanco(db, usuario.id, id),
    db.from("avaliacoes").select("estrelas, comentario").eq("simulado_id", id).eq("usuario_id", usuario.id).maybeSingle(),
    dadosDoFim(usuario.id, id),
  ]);
  return (
    <>
      <Resultado simulado={simulado} questoes={resultado?.questoes ?? []} inicial={resultado?.tentativa ?? null}
        avaliacao={av ? { estrelas: av.estrelas, comentario: av.comentario ?? "" } : null}
        acao={fim ? <CompartilharResultado simuladoId={id} notaInicial={fim.etiqueta?.aprovado ?? false} gatilho="botao" texto="Compartilhar" /> : undefined}
      />
      {resultado?.tentativa && (
        <Container className="pb-16">
          <Suspense fallback={null}>
            <Oferta db={db} usuarioId={usuario.id} simuladoId={id} />
          </Suspense>
        </Container>
      )}
    </>
  );
}

export default function ResultadoPage({ params }: PageProps<"/simulados/[id]/resultado">) {
  return (
    <Suspense fallback={<Container className="py-16 text-muted">Carregando resultado…</Container>}>
      <Conteudo params={params} />
    </Suspense>
  );
}
