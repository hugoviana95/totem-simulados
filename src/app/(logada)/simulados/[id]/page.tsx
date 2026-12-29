import { EsqueletoProva } from "@/components/carregando";
import { liberarParaAdmin } from "@/lib/acesso-admin";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { adminVerificado, enderecoVerificacao, exigirUsuario } from "@/lib/auth";
import {
  cliente,
  iniciarTentativa,
  paraTentativa,
  questoesDoBanco,
  simuladoDoBanco,
  temAcesso,
  descartarTentativasAbertas,
  temTentativaNoTempo,
} from "@/lib/banco";
import { getQuestoes, getSimulado } from "@/lib/dados";
import { Avisos } from "./avisos";
import { Prova } from "./prova";

export async function generateMetadata({ params }: PageProps<"/simulados/[id]">): Promise<Metadata> {
  const { id } = await params;
  const s = (await simuladoDoBanco(id))?.simulado ?? getSimulado(id);
  return { title: s ? `${s.concursoCurto} · ${s.titulo}` : "Simulado" };
}

/** Prévia sem banco: questões do arquivo/exemplo e respostas guardadas no navegador. */
function ProvaPrevia({ id, iniciar }: { id: string; iniciar: boolean }) {
  const simulado = getSimulado(id);
  if (!simulado || simulado.status === "em-breve") notFound();
  if (!iniciar) {
    return (
      <Avisos
        simuladoId={id}
        titulo={`${simulado.concursoCurto} · ${simulado.titulo}`}
        questoes={getQuestoes(simulado).length}
        duracaoMin={simulado.duracaoMin}
        fase={simulado.fase}
      />
    );
  }
  // O gabarito não vai para o navegador durante a prova.
  const questoes = getQuestoes(simulado).map(({ id, numero, materia, enunciado, alternativas, textoBase, formato }) => ({
    id,
    numero,
    materia,
    enunciado,
    alternativas,
    textoBase,
    formato,
  }));
  return <Prova simulado={simulado} questoes={questoes} />;
}

async function Conteudo({
  params,
  searchParams,
}: {
  params: PageProps<"/simulados/[id]">["params"];
  searchParams: PageProps<"/simulados/[id]">["searchParams"];
}) {
  const { id } = await params;
  // Sem ?iniciar=1, mostra os avisos antes de abrir a tentativa (o cronômetro começa ao abrir).
  const iniciar = (await searchParams).iniciar === "1";
  const doBanco = await simuladoDoBanco(id);
  if (!doBanco) return <ProvaPrevia id={id} iniciar={iniciar} />;

  const { simulado } = doBanco;
  const usuario = await exigirUsuario(`/simulados/${id}`);
  const db = (await cliente())!;

  if (!(await temAcesso(db, usuario.id, id))) {
    if (usuario.papel === "admin") {
      if (!adminVerificado(usuario)) redirect(enderecoVerificacao(`/simulados/${id}`));
      if (!(await liberarParaAdmin(usuario.id, id))) throw new Error("Não foi possível liberar o simulado para o admin.");
    } else if (simulado.status === "gratis") {
      const { error } = await db.rpc("liberar_simulado", { p_simulado: id });
      if (error) throw error;
    } else {
      // O 1º simulado do cargo é o grátis da conta (um por conta); senão, página Comprar simulado.
      const { data: liberado, error } = await db.rpc("resgatar_primeiro_gratis", { p_simulado: id });
      if (error) throw error;
      if (!liberado) redirect(`/comprar?simulado=${id}`);
    }
  }

  const questoes = await questoesDoBanco(db, id);
  if (questoes.length === 0) notFound();
  // Sem ?iniciar=1: tela de avisos. Uma tentativa aberta aqui foi abandonada e é descartada.
  // Com ?iniciar=1 (o endereço da prova), recarregar a página retoma a mesma tentativa.
  if (!iniciar) {
    // Prova aberta ainda dentro do tempo (aba recarregada por uma versão antiga do site, ou fechada
    // pelo celular): volta para ela em vez de apagar. Passado o tempo da prova, é abandono e descarta.
    if (await temTentativaNoTempo(db, usuario.id, id, simulado.duracaoMin + 30)) redirect(`/simulados/${id}?iniciar=1`);
    await descartarTentativasAbertas(db, usuario.id, id);
    return (
      <Avisos
        simuladoId={id}
        titulo={`${simulado.concursoCurto} · ${simulado.titulo}`}
        questoes={questoes.length}
        duracaoMin={simulado.duracaoMin}
        fase={simulado.fase}
      />
    );
  }
  const linha = await iniciarTentativa(db, id);
  const { data: acesso } = await db.from("acessos").select("origem").eq("usuario_id", usuario.id).eq("simulado_id", id).maybeSingle();
  const tentativa = paraTentativa(linha, questoes);

  return (
    <Prova
      simulado={simulado}
      questoes={questoes.map(({ id, numero, materia, enunciado, alternativas, textoBase, formato }) => ({
        id,
        numero,
        materia,
        enunciado,
        alternativas,
        textoBase,
        formato,
      }))}
      banco={{ tentativaId: linha.id, tentativa }}
      usuario={{ nome: usuario.nome, email: usuario.email, admin: usuario.papel === "admin" }}
      gratis={acesso?.origem === "gratis"}
    />
  );
}

export default function SimuladoPage({ params, searchParams }: PageProps<"/simulados/[id]">) {
  return (
    <Suspense fallback={<EsqueletoProva />}>
      <Conteudo params={params} searchParams={searchParams} />
    </Suspense>
  );
}
