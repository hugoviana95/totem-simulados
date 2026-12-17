"use client";

import { useEffect, useMemo, useState } from "react";
import { BotaoLink, Cartao, Container } from "@/components/ui";
import { ALUNO_EXEMPLO, type Questao, type Simulado } from "@/lib/dados";
import { lerTentativa, type Tentativa } from "@/lib/tentativa";

type Filtro = "todas" | "erradas" | "branco";

function duracaoTexto(ms: number) {
  const min = Math.round(ms / 60000);
  const h = Math.floor(min / 60);
  return h ? `${h}h ${String(min % 60).padStart(2, "0")}min` : `${min} min`;
}

export function Resultado({ simulado, questoes }: { simulado: Simulado; questoes: Questao[] }) {
  const [tentativa, setTentativa] = useState<Tentativa | null | undefined>(undefined);
  const [filtro, setFiltro] = useState<Filtro>("todas");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- estado só existe no navegador
    setTentativa(lerTentativa(simulado.id));
  }, [simulado.id]);

  const respostas = useMemo(() => tentativa?.respostas ?? {}, [tentativa]);

  const calc = useMemo(() => {
    let acertos = 0, branco = 0;
    const porMateria = new Map<string, { certo: number; total: number }>();
    for (const q of questoes) {
      const r = respostas[q.numero];
      const m = porMateria.get(q.materia) ?? { certo: 0, total: 0 };
      m.total++;
      if (r == null) branco++;
      else if (r === q.gabarito) {
        acertos++;
        m.certo++;
      }
      porMateria.set(q.materia, m);
    }
    return {
      acertos,
      branco,
      erros: questoes.length - acertos - branco,
      nota: Math.round((acertos / questoes.length) * 100),
      porMateria: [...porMateria.entries()].map(([nome, v]) => ({ nome, pct: Math.round((v.certo / v.total) * 100), ...v })),
    };
  }, [questoes, respostas]);

  if (tentativa === undefined) return <Container className="py-16 text-muted">Carregando resultado…</Container>;

  if (!tentativa?.entregueEm) {
    return (
      <Container className="flex flex-col items-start gap-4 py-16">
        <h1 className="text-2xl font-bold">Você ainda não entregou este simulado</h1>
        <p className="text-muted">Faça a prova e entregue para ver nota, ranking e gabarito comentado.</p>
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
          <h1 className="text-[32px] font-bold tracking-tight">Seu resultado</h1>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <Cartao className="flex flex-col gap-1.5 p-5">
            <span className="text-[13px] text-muted">Nota</span>
            <span className="text-4xl font-bold tracking-[-0.03em]">{calc.nota}%</span>
            <span className="font-mono text-[13px] text-muted">{calc.acertos} de {questoes.length} questões</span>
          </Cartao>
          <Cartao className="flex flex-col gap-1.5 p-5">
            <span className="text-[13px] text-muted">Posição no ranking</span>
            <span className="text-4xl font-bold tracking-[-0.03em]">#{ALUNO_EXEMPLO.posicao}</span>
            <span className="font-mono text-[13px] text-muted">de {ALUNO_EXEMPLO.candidatos} · exemplo</span>
          </Cartao>
          <Cartao className="flex flex-col gap-1.5 p-5">
            <span className="text-[13px] text-muted">Respostas</span>
            <span className="font-mono text-[15px] leading-7">
              <span className="text-ok">{calc.acertos} certas</span>
              <br />
              <span className="text-danger">{calc.erros} erradas</span>
              <br />
              <span className="text-warn">{calc.branco} em branco</span>
            </span>
          </Cartao>
          <Cartao className="flex flex-col gap-1.5 p-5">
            <span className="text-[13px] text-muted">Tempo usado</span>
            <span className="text-4xl font-bold tracking-[-0.03em]">{duracaoTexto(tentativa.entregueEm - tentativa.inicio)}</span>
            <span className="font-mono text-[13px] text-muted">de {duracaoTexto(simulado.duracaoMin * 60000)}</span>
          </Cartao>
        </div>

        <Cartao className="flex flex-col gap-4 p-6">
          <h2 className="text-base font-semibold">Por matéria</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-8 gap-y-4">
            {calc.porMateria.map((m) => (
              <div key={m.nome} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>{m.nome}</span>
                  <span className={`font-mono ${m.pct >= 65 ? "text-ok" : m.pct < 50 ? "text-warn" : "text-fg"}`}>
                    {m.certo}/{m.total} · {m.pct}%
                  </span>
                </div>
                <div className="h-1.5 rounded-md bg-line">
                  <div
                    className={`h-1.5 rounded-md ${m.pct >= 65 ? "bg-ok-fill" : m.pct < 50 ? "bg-warn-fill" : "bg-accent"}`}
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
            <div role="group" aria-label="Filtrar questões" className="flex gap-1 rounded-lg border border-line p-1 text-sm">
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
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-5 py-4">
                      <span className="font-mono text-[13px] text-muted">Q{String(q.numero).padStart(2, "0")}</span>
                      <span className="flex-1 text-[15px]">{q.materia}</span>
                      <span className="font-mono text-[13px]">
                        {r == null ? (
                          <span className="text-warn">em branco</span>
                        ) : certo ? (
                          <span className="text-ok">{r} · certa</span>
                        ) : (
                          <span className="text-danger">{r} · errada</span>
                        )}
                        <span className="text-muted"> · gabarito {q.gabarito}</span>
                      </span>
                      <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">⌄</span>
                    </summary>
                    <div className="flex flex-col gap-3 border-t border-line px-5 py-4 text-[15px] leading-relaxed">
                      <p className="whitespace-pre-line">{q.enunciado}</p>
                      <p className="text-muted">{q.comentario}</p>
                      {q.justificativas && (
                        <ul className="flex flex-col gap-1.5 text-[14px] text-muted">
                          {q.alternativas.map((a) => (
                            <li key={a.letra} className={a.letra === q.gabarito ? "text-ok" : undefined}>
                              <span className="font-mono">{a.letra}</span> {a.texto}
                              <br />
                              <span className="text-[13px]">{q.justificativas?.[a.letra]}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </details>
                </li>
              );
            })}
            {visiveis.length === 0 && <li className="text-muted">Nenhuma questão neste filtro.</li>}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <BotaoLink href="/painel" variante="secundario">Voltar ao painel</BotaoLink>
          <BotaoLink href="/comprar">Próximo simulado</BotaoLink>
        </div>
      </Container>
    </main>
  );
}
