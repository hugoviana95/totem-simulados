import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { BotaoEnviar } from "@/components/botao-enviar";
import { BotaoLink, Cartao, Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import {
  cliente,
  iniciarTentativa,
  paraTentativa,
  questoesDoBanco,
  saldoCreditos,
  simuladoDoBanco,
  temAcesso,
} from "@/lib/banco";
import { getQuestoes, getSimulado } from "@/lib/dados";
import { liberarComCredito } from "./acoes";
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

  const { simulado, precoCreditos } = doBanco;
  const usuario = await exigirUsuario(`/simulados/${id}`);
  const db = (await cliente())!;

  if (!(await temAcesso(db, usuario.id, id))) {
    if (simulado.status === "gratis") {
      const { error } = await db.rpc("liberar_simulado", { p_simulado: id });
      if (error) throw error;
    } else {
      const saldo = await saldoCreditos(db, usuario.id);
      return <Liberar simuladoId={id} titulo={`${simulado.concursoCurto} · ${simulado.titulo}`} preco={precoCreditos} saldo={saldo} />;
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

function Liberar({ simuladoId, titulo, preco, saldo }: { simuladoId: string; titulo: string; preco: number; saldo: number }) {
  const falta = saldo < preco;
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: titulo }]} />
      <main>
        <Container className="flex justify-center pt-16 pb-16">
          <Cartao className="flex w-full max-w-[440px] flex-col gap-4 p-6">
            <h1 className="text-xl font-bold">Liberar {titulo}</h1>
            <p className="text-[15px] leading-relaxed text-muted">
              Este simulado custa <strong className="text-fg">{preco} {preco === 1 ? "crédito" : "créditos"}</strong>. Você tem{" "}
              <strong className="text-fg tabular-nums">{saldo}</strong>. Depois de liberado, ele fica na sua conta.
            </p>
            {falta ? (
              <BotaoLink href="/comprar">Comprar créditos</BotaoLink>
            ) : (
              <form action={liberarComCredito}>
                <input type="hidden" name="simulado" value={simuladoId} />
                <BotaoEnviar className="w-full">
                  Usar {preco} {preco === 1 ? "crédito" : "créditos"} e começar
                </BotaoEnviar>
              </form>
            )}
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
