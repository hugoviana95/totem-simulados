"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { IconePainel, IconeRefazer } from "@/components/icones";
import { BotaoLink, Cartao, Container } from "@/components/ui";
import { CartaoRanking, ComparacaoCortes } from "@/components/desempenho";
import { ALUNO_EXEMPLO, RANKING_VISIVEL, type Questao, type Simulado } from "@/lib/dados";
import { AvaliarSimulado, ReportarErro, type AvaliacaoInicial } from "./avaliacao";
import { formatarSegundos, lerTentativa, type Tentativa } from "@/lib/tentativa";

type Filtro = "todas" | "erradas" | "branco";

function duracaoTexto(ms: number) {
  if (ms < 60000) return `${Math.round(ms / 1000)}s`;
  const min = Math.round(ms / 60000);
  const h = Math.floor(min / 60);
  return h ? `${h}h ${String(min % 60).padStart(2, "0")}min` : `${min} min`;
}

export function Resultado({
  simulado,
  questoes,
  inicial,
  avaliacao,
  acao,
}: {
  simulado: Simulado;
  questoes: Questao[];
  /** Tentativa corrigida vinda do banco (null = ainda não entregou). Sem ela, lê a prévia do navegador. */
  inicial?: Tentativa | null;
  /** Só com banco: avaliação já feita (null = ainda não avaliou). Sem a prop, não mostra avaliação nem reporte. */
  avaliacao?: AvaliacaoInicial;
  /** Ação ao lado do título (ex.: Compartilhar). */
  acao?: ReactNode;
}) {
  const comBanco = avaliacao !== undefined;
  const [tentativa, setTentativa] = useState<Tentativa | null | undefined>(inicial);
  const [filtro, setFiltro] = useState<Filtro>("todas");

  useEffect(() => {
    if (inicial !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- estado só existe no navegador
    setTentativa(lerTentativa(simulado.id));
  }, [simulado.id, inicial]);

  const respostas = useMemo(() => tentativa?.respostas ?? {}, [tentativa]);
  const tempos = useMemo(() => tentativa?.tempos ?? {}, [tentativa]);

  const calc = useMemo(() => {
    let acertos = 0, branco = 0, descontos = 0;
    // Tempo médio conta só as questões em que o aluno passou algum tempo.
    const porMateria = new Map<string, { certo: number; total: number; ms: number; vistas: number }>();
    for (const q of questoes) {
      const r = respostas[q.numero];
      const m = porMateria.get(q.materia) ?? { certo: 0, total: 0, ms: 0, vistas: 0 };
      m.total++;
      if (tempos[q.numero]) {
        m.ms += tempos[q.numero];
        m.vistas++;
      }
      if (r == null) branco++;
      else if (r === q.gabarito) {
        acertos++;
        m.certo++;
      } else if (q.formato === "certo_errado") descontos++; // Certo ou Errado: o erro desconta 1 ponto
      porMateria.set(q.materia, m);
    }
    return {
      acertos,
      branco,
      erros: questoes.length - acertos - branco,
      descontaErro: questoes.some((q) => q.formato === "certo_errado"),
      pontos: acertos - descontos,
      nota: Math.round(((acertos - descontos) / questoes.length) * 100),
      porMateria: [...porMateria.entries()].map(([nome, v]) => ({
        nome,
        pct: Math.round((v.certo / v.total) * 100),
        mediaMs: v.vistas ? v.ms / v.vistas : null, // média de tempo por questão da matéria
        ...v,
      })),
      mediaGeralMs: Object.keys(tempos).length
        ? Object.values(tempos).reduce((a, b) => a + b, 0) / Object.keys(tempos).length
        : null,
    };
  }, [questoes, respostas, tempos]);

  if (tentativa === undefined) return <Container className="py-16 text-muted">Carregando resultado…</Container>;

  if (!tentativa?.entregueEm) {
    return (
      <Container className="flex flex-col items-start gap-4 py-16">
        <h1 className="text-2xl font-bold">Você ainda não entregou este simulado</h1>
        <p className="text-muted">Faça a prova e entregue para ver nota, desempenho e gabarito comentado.</p>
        <BotaoLink href={`/simulados/${simulado.id}`}>Ir para a prova</BotaoLink>
      </Container>
    );
  }

  const visiveis = questoes.filter((q) => {
    const r = respostas[q.numero];
    if (filtro === "erradas") return r != null && r !== q.gabarito;
    if (filtro === "branco") return r == null;
    return true;
  });

  return (
    <main>
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-xs tracking-[0.08em] text-muted uppercase">
            {simulado.concursoCurto} · {simulado.banca} · {simulado.titulo}
          </span>
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[32px] font-bold tracking-tight">Seu resultado</h1>
            {acao}
          </div>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <Cartao className="flex flex-col gap-1.5 p-5">
            <span className="text-sm text-muted">Nota</span>
            <span className="text-4xl font-bold tracking-[-0.03em]">{calc.nota}%</span>
            <span className="font-mono text-sm text-muted">
              {calc.descontaErro
                ? `${calc.pontos} ${Math.abs(calc.pontos) === 1 ? "ponto" : "pontos"} de ${questoes.length} · cada erro desconta 1`
                : `${calc.acertos} de ${questoes.length} questões`}
            </span>
          </Cartao>
          {RANKING_VISIVEL && <CartaoRanking simulado={simulado} posicao={ALUNO_EXEMPLO.posicao} />}
          <Cartao className="flex flex-col gap-1.5 p-5">
            <span className="text-sm text-muted">Respostas</span>
            <span className="font-mono text-base leading-7">
              <span className="text-ok">{calc.acertos} certas</span>
              <br />
              <span className="text-danger">{calc.erros} erradas</span>
              <br />
              <span className="text-warn">{calc.branco} em branco</span>
            </span>
          </Cartao>
          <Cartao className="flex flex-col gap-1.5 p-5">
            <span className="text-sm text-muted">Tempo usado</span>
            <span className="text-4xl font-bold tracking-[-0.03em]">{duracaoTexto(tentativa.entregueEm - tentativa.inicio)}</span>
            <span className="font-mono text-sm text-muted">
              prova oficial: {duracaoTexto(simulado.duracaoMin * 60000)} {calc.mediaGeralMs != null && <> · {formatarSegundos(calc.mediaGeralMs)} por questão</>}
            </span>
          </Cartao>
        </div>

        <ComparacaoCortes simulado={simulado} acertos={calc.acertos} erros={calc.erros} />

        {comBanco && <AvaliarSimulado simuladoId={simulado.id} inicial={avaliacao ?? null} />}

        <Cartao className="flex flex-col gap-4 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold">Por matéria</h2>
            <span className="font-mono text-xs text-muted">acertos · tempo médio por questão</span>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-8 gap-y-4">
            {calc.porMateria.map((m) => (
              <div key={m.nome} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>{m.nome}</span>
                  <span className={`font-mono ${m.pct >= 65 ? "text-ok" : m.pct < 50 ? "text-warn" : "text-fg"}`}>
                    {m.certo}/{m.total} · {m.pct}%
                  </span>
                </div>
                <span className="font-mono text-xs text-muted">⏱ {m.mediaMs != null ? `${formatarSegundos(m.mediaMs)} por questão` : "nenhuma questão aberta"}</span>
                <div className="h-1.5 rounded-md bg-line">
                  <div
                    className={`h-1.5 rounded-md ${m.pct >= 65 ? "bg-ok-fill" : m.pct < 50 ? "bg-warn-fill" : "bg-grafico"}`}
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Cartao>

        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Gabarito comentado</h2>
            <div role="group" aria-label="Filtrar questões" className="flex gap-1 rounded-lg border border-line bg-surface p-1 text-sm">
              {(
                [
                  ["todas", "Todas"],
                  ["erradas", `Erradas (${calc.erros})`],
                  ["branco", `Em branco (${calc.branco})`],
                ] as const
              ).map(([v, rotulo]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={filtro === v}
                  onClick={() => setFiltro(v)}
                  className={`cursor-pointer rounded-md px-3 py-2 ${filtro === v ? "bg-accent-soft font-medium text-accent-text" : "text-muted hover:text-fg"}`}
                >
                  {rotulo}
                </button>
              ))}
            </div>
          </div>

          <ul className="flex flex-col gap-3">
            {visiveis.map((q) => {
              const r = respostas[q.numero];
              const certo = r === q.gabarito;
              return (
                <li key={q.numero}>
                  <details className="group rounded-xl border border-line bg-surface">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 sm:px-5 [&::-webkit-details-marker]:hidden">
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <p className="flex min-w-0 items-baseline gap-2 text-base">
                          <span className="flex-none text-sm text-muted tabular-nums">Q{String(q.numero).padStart(2, "0")}</span>
                          <span className="truncate">
                            {q.assunto?.nome ?? q.materia}
                          </span>
                        </p>
                        <p className="truncate text-sm tabular-nums whitespace-nowrap">
                          {r == null ? (
                            <span className="text-warn">Em branco</span>
                          ) : certo ? (
                            <span className="text-ok">{r} · certa</span>
                          ) : (
                            <span className="text-danger">{r} · errada</span>
                          )}
                          <span className="text-muted"> · gabarito {q.gabarito}</span>
                          {q.assunto && <span className="text-muted"> · {[q.materia, q.assunto.subtopico].filter(Boolean).join(" · ")}</span>}
                          {tempos[q.numero] != null && <span className="text-muted"> · {formatarSegundos(tempos[q.numero])}</span>}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-botao-borda bg-botao text-fg transition-colors group-hover:bg-botao-hover"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 transition-transform group-open:rotate-180">
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </span>
                    </summary>
                    <div className="flex flex-col gap-3 border-t border-line px-5 py-4 text-base leading-relaxed">
                      <p className="whitespace-pre-line">{q.enunciado}</p>
                      <p className="text-muted">{q.comentario}</p>
                      {q.justificativas && (
                        <ul className="flex flex-col gap-1.5 text-sm text-muted">
                          {q.alternativas.map((a) => (
                            <li key={a.letra} className={a.letra === q.gabarito ? "text-ok" : undefined}>
                              <span className="font-mono">{a.letra}</span> {a.texto}
                              <br />
                              <span className="text-sm">{q.justificativas?.[a.letra]}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {comBanco && q.id && <ReportarErro questaoId={q.id} />}
                    </div>
                  </details>
                </li>
              );
            })}
            {visiveis.length === 0 && <li className="text-muted">Nenhuma questão neste filtro.</li>}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <BotaoLink href="/painel" icone={<IconePainel />}>Voltar ao painel</BotaoLink>
          <BotaoLink href={`/simulados/${simulado.id}`} icone={<IconeRefazer />}>Refazer este simulado</BotaoLink>
          <BotaoLink href="/comprar">Próximo simulado</BotaoLink>
        </div>
      </Container>
    </main>
  );
}
