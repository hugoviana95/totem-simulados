import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { EsqueletoProva } from "@/components/carregando";
import { exigirUsuario } from "@/lib/auth";
import { cliente, questoesDoBanco, simuladoDoBanco, temAcesso } from "@/lib/banco";
import { BarraImpressao } from "./barra";

export const metadata: Metadata = { title: "Simulado em PDF", robots: { index: false } };

/**
 * Caderno de questões para imprimir ou salvar em PDF (pelo navegador).
 * Só para quem tem acesso ao simulado (comprou, cortesia ou grátis com conta).
 * Nunca leva gabarito, comentário nem justificativa: só enunciado, texto-base e alternativas.
 */
async function Conteudo({ params }: { params: PageProps<"/simulados/[id]/pdf">["params"] }) {
  const { id } = await params;
  const doBanco = await simuladoDoBanco(id);
  if (!doBanco) notFound();
  const { simulado } = doBanco;
  const usuario = await exigirUsuario(`/simulados/${id}/pdf`);
  const db = (await cliente())!;

  if (!(await temAcesso(db, usuario.id, id))) {
    if (simulado.status === "gratis" || simulado.exemplo) {
      const { error } = await db.rpc("liberar_simulado", { p_simulado: id });
      if (error) throw error;
    } else {
      redirect(`/comprar?simulado=${id}`);
    }
  }

  // Só os campos que podem ir para o papel (o objeto do banco traz um gabarito de mentira; não passa adiante).
  const questoes = (await questoesDoBanco(db, id)).map(({ numero, materia, enunciado, alternativas, textoBase }) => ({
    numero,
    materia,
    enunciado,
    alternativas: alternativas.map(({ letra, texto }) => ({ letra, texto })),
    textoBase: textoBase ? { id: textoBase.id, titulo: textoBase.titulo, conteudo: textoBase.conteudo, fonte: textoBase.fonte } : undefined,
  }));
  if (questoes.length === 0) notFound();

  const letras = [...new Set(questoes.flatMap((q) => q.alternativas.map((a) => a.letra)))].sort();
  const licenca = `Uso pessoal de ${usuario.nome || usuario.email} · ${usuario.email} · Proibida a reprodução`;
  const titulo = `${simulado.concursoCurto} · ${simulado.titulo}`;

  return (
    <div className="caderno mx-auto max-w-[800px] px-6 py-8 text-fg print:max-w-none print:p-0">
      <BarraImpressao simuladoId={id} />

      <header className="flex flex-col gap-2 border-b border-line pb-6">
        <p className="text-sm text-muted">Totem Simulados · Caderno de questões</p>
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">{titulo}</h1>
        <p className="text-sm text-muted tabular-nums">
          {questoes.length} questões · {simulado.banca} · tempo de prova: {Math.floor(simulado.duracaoMin / 60)}h
          {simulado.duracaoMin % 60 ? `${simulado.duracaoMin % 60}min` : ""}
        </p>
        <p className="max-w-[70ch] text-sm leading-relaxed">
          Marque suas respostas na folha de respostas, no fim do caderno. Depois, faça o simulado no site para ver a nota,
          o gabarito comentado e o seu desempenho por matéria.
        </p>
      </header>

      <ol className="mt-6 flex flex-col gap-6">
        {questoes.map((q, i) => {
          const novaMateria = i === 0 || questoes[i - 1].materia !== q.materia;
          const novoTexto = q.textoBase && (i === 0 || questoes[i - 1].textoBase?.id !== q.textoBase.id);
          return (
            <li key={q.numero} className="flex flex-col gap-3">
              {novaMateria && <h2 className="mt-2 border-b border-line pb-1 text-xl font-semibold break-after-avoid">{q.materia}</h2>}
              {novoTexto && q.textoBase && (
                <div className="flex flex-col gap-2 rounded-lg border border-line p-4 text-base leading-relaxed">
                  <p className="font-semibold">{q.textoBase.titulo}</p>
                  <div className="flex flex-col gap-2 whitespace-pre-line">{q.textoBase.conteudo}</div>
                  {q.textoBase.fonte && <p className="text-sm text-muted">{q.textoBase.fonte}</p>}
                </div>
              )}
              <div className="flex flex-col gap-2 break-inside-avoid">
                <p className="text-base leading-relaxed whitespace-pre-line">
                  <span className="font-semibold tabular-nums">{q.numero}. </span>
                  {q.enunciado}
                </p>
                <ul className="flex flex-col gap-1.5 pl-1 text-base leading-relaxed">
                  {q.alternativas.map((a) => (
                    <li key={a.letra} className="flex gap-2">
                      <span className="flex-none font-semibold">({a.letra})</span>
                      <span>{a.texto}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>

      <section className="mt-10 break-before-page">
        <h2 className="text-xl font-semibold">Folha de respostas</h2>
        <p className="mt-1 text-sm text-muted">{titulo} · preencha um círculo por questão.</p>
        <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1.5 sm:grid-cols-3 print:grid-cols-3">
          {questoes.map((q) => (
            <div key={q.numero} className="flex items-center gap-2 text-sm tabular-nums break-inside-avoid">
              <span className="w-8 text-right font-semibold">{q.numero}</span>
              {letras.map((l) => (
                <span key={l} className="flex h-5 w-5 items-center justify-center rounded-full border border-fg/60 text-xs">
                  {l}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      <footer className="licenca mt-10 border-t border-line pt-2 text-xs text-muted">{licenca}</footer>
    </div>
  );
}

export default function PdfPage({ params }: PageProps<"/simulados/[id]/pdf">) {
  return (
    <Suspense fallback={<EsqueletoProva />}>
      <Conteudo params={params} />
    </Suspense>
  );
}
