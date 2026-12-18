import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { BotaoLink, Cartao, Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import {
  cliente,
  iniciarTentativa,
  paraTentativa,
  questoesDoBanco,
  simuladoDoBanco,
  temAcesso,
} from "@/lib/banco";
import { formatarPreco, getQuestoes, getSimulado } from "@/lib/dados";
import { Prova } from "./prova";

export async function generateMetadata({ params }: PageProps<"/simulados/[id]">): Promise<Metadata> {
  const { id } = await params;
  const s = (await simuladoDoBanco(id))?.simulado ?? getSimulado(id);
  return { title: s ? `${s.concursoCurto} · ${s.titulo}` : "Simulado" };
}

/** Prévia sem banco: questões do arquivo/exemplo e respostas guardadas no navegador. */
function ProvaPrevia({ id }: { id: string }) {
  const simulado = getSimulado(id);
  if (!simulado || simulado.status === "em-breve") notFound();
  // O gabarito não vai para o navegador durante a prova.
  const questoes = getQuestoes(simulado).map(({ id, numero, materia, enunciado, alternativas, textoBase }) => ({
    id,
    numero,
    materia,
    enunciado,
    alternativas,
    textoBase,
  }));
  return <Prova simulado={simulado} questoes={questoes} />;
}

async function Conteudo({ params }: { params: PageProps<"/simulados/[id]">["params"] }) {
  const { id } = await params;
  const doBanco = await simuladoDoBanco(id);
  if (!doBanco) return <ProvaPrevia id={id} />;

  const { simulado } = doBanco;
  const usuario = await exigirUsuario(`/simulados/${id}`);
  const db = (await cliente())!;

  if (!(await temAcesso(db, usuario.id, id))) {
    if (simulado.status === "gratis") {
      const { error } = await db.rpc("liberar_simulado", { p_simulado: id });
      if (error) throw error;
    } else {
      return <Comprar simuladoId={id} titulo={`${simulado.concursoCurto} · ${simulado.titulo}`} preco={simulado.preco ?? null} />;
    }
  }

  const questoes = await questoesDoBanco(db, id);
  if (questoes.length === 0) notFound();
  const linha = await iniciarTentativa(db, id);
  const tentativa = paraTentativa(linha, questoes);

  return (
    <Prova
      simulado={simulado}
      questoes={questoes.map(({ id, numero, materia, enunciado, alternativas, textoBase }) => ({
        id,
        numero,
        materia,
        enunciado,
        alternativas,
        textoBase,
      }))}
      banco={{ tentativaId: linha.id, tentativa }}
    />
  );
}

/** Simulado pago que o aluno ainda não comprou. */
function Comprar({ simuladoId, titulo, preco }: { simuladoId: string; titulo: string; preco: number | null }) {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: titulo }]} />
      <main>
        <Container className="flex justify-center pt-16 pb-16">
          <Cartao className="flex w-full max-w-[440px] flex-col gap-4 p-6">
            <h1 className="text-xl font-bold">{titulo}</h1>
            <p className="text-[15px] leading-relaxed text-muted">
              Este simulado custa <strong className="text-fg tabular-nums">{formatarPreco(preco)}</strong>. Depois da
              compra, ele fica na sua conta e você pode refazer quantas vezes quiser.
            </p>
            <BotaoLink href={`/comprar?simulado=${simuladoId}`}>Comprar com Pix</BotaoLink>
          </Cartao>
        </Container>
      </main>
    </>
  );
}

export default function SimuladoPage({ params }: PageProps<"/simulados/[id]">) {
  return (
    <Suspense fallback={<Container className="py-16 text-muted">Carregando a prova…</Container>}>
      <Conteudo params={params} />
    </Suspense>
  );
}
