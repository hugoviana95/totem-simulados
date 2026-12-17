"use client";

import { useState } from "react";
import { Cartao } from "./ui";
import { RANKING_MINIMO, type Letra, type Questao, type Simulado } from "@/lib/dados";

type Linha = { chave: string; rotulo: string; detalhe?: string; certo: number; total: number };

const NOMES_DIFICULDADE = { facil: "Fácil", media: "Média", dificil: "Difícil" } as const;
const NOMES_HABILIDADE = {
  conhecimento: "Conhecimento",
  compreensao: "Compreensão",
  aplicacao: "Aplicação",
  analise: "Análise",
} as const;

function agrupar(questoes: Questao[], respostas: Record<number, Letra>, chave: (q: Questao) => Omit<Linha, "certo" | "total"> | null) {
  const mapa = new Map<string, Linha>();
  for (const q of questoes) {
    const k = chave(q);
    if (!k) continue;
    const l = mapa.get(k.chave) ?? { ...k, certo: 0, total: 0 };
    l.total++;
    if (respostas[q.numero] === q.gabarito) l.certo++;
    mapa.set(k.chave, l);
  }
  return [...mapa.values()];
}

function tom(pct: number) {
  if (pct >= 65) return { texto: "text-ok", barra: "bg-ok-fill" };
  if (pct < 50) return { texto: "text-warn", barra: "bg-warn-fill" };
  return { texto: "text-fg", barra: "bg-accent" };
}

type Aba = "materia" | "assunto" | "dificuldade";

/** Desempenho com recortes por matéria, assunto do edital e dificuldade. */
export function PainelDesempenho({ questoes, respostas }: { questoes: Questao[]; respostas: Record<number, Letra> }) {
  const temAssunto = questoes.some((q) => q.assunto);
  const temDificuldade = questoes.some((q) => q.dificuldade);
  const [aba, setAba] = useState<Aba>("materia");

  const abas: { id: Aba; rotulo: string }[] = [
    { id: "materia", rotulo: "Por matéria" },
    ...(temAssunto ? [{ id: "assunto" as const, rotulo: "Por assunto do edital" }] : []),
    ...(temDificuldade ? [{ id: "dificuldade" as const, rotulo: "Por dificuldade" }] : []),
  ];

  let linhas: Linha[];
  if (aba === "assunto") {
    linhas = agrupar(questoes, respostas, (q) =>
      q.assunto ? { chave: q.assunto.id, rotulo: q.assunto.nome, detalhe: `${q.materia} · item ${q.assunto.itemEdital}` } : null,
    ).sort((a, b) => a.certo / a.total - b.certo / b.total || b.total - a.total);
  } else if (aba === "dificuldade") {
    const ordem = ["facil", "media", "dificil"];
    linhas = agrupar(questoes, respostas, (q) =>
      q.dificuldade ? { chave: q.dificuldade, rotulo: NOMES_DIFICULDADE[q.dificuldade] } : null,
    ).sort((a, b) => ordem.indexOf(a.chave) - ordem.indexOf(b.chave));
  } else {
    linhas = agrupar(questoes, respostas, (q) => ({ chave: q.materia, rotulo: q.materia }));
  }

  return (
    <Cartao className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Seu desempenho</h2>
        {abas.length > 1 && (
          <div role="tablist" aria-label="Recorte do desempenho" className="flex flex-wrap gap-1 rounded-lg border border-line p-1 text-sm">
            {abas.map((a) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={aba === a.id}
                onClick={() => setAba(a.id)}
                className={`cursor-pointer rounded-md px-3 py-2 ${aba === a.id ? "bg-accent-soft font-medium text-accent-text" : "text-muted hover:text-fg"}`}
              >
                {a.rotulo}
              </button>
            ))}
          </div>
        )}
      </div>
      {aba === "assunto" && (
        <p className="text-sm text-muted">Do assunto em que você mais errou para o que mais acertou. Comece a revisão pelo topo.</p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead className="text-left text-muted">
            <tr>
              <th scope="col" className="py-2 pr-4 font-medium">{abas.find((a) => a.id === aba)?.rotulo.replace("Por ", "").replace(/^./, (c) => c.toUpperCase())}</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Acertos</th>
              <th scope="col" className="w-[35%] py-2 font-medium">Aproveitamento</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => {
              const pct = Math.round((l.certo / l.total) * 100);
              const t = tom(pct);
              return (
                <tr key={l.chave} className="border-t border-line">
                  <th scope="row" className="py-3 pr-4 text-left font-normal">
                    <span className="block">{l.rotulo}</span>
                    {l.detalhe && <span className="block text-xs text-muted">{l.detalhe}</span>}
                  </th>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {l.certo}/{l.total}
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 flex-1 rounded-md bg-line" aria-hidden="true">
                        <div className={`h-1.5 rounded-md ${t.barra}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className={`w-10 text-right font-medium tabular-nums ${t.texto}`}>{pct}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Cartao>
  );
}

type AbaQuestao = "gabarito" | "detalhes" | "estatisticas";

/** Abas dentro de cada questão do gabarito: comentário, dados da questão e estatísticas. */
export function AbasQuestao({ questao: q, simulado }: { questao: Questao; simulado: Simulado }) {
  const [aba, setAba] = useState<AbaQuestao>("gabarito");
  const abas: { id: AbaQuestao; rotulo: string }[] = [
    { id: "gabarito", rotulo: "Gabarito comentado" },
    { id: "detalhes", rotulo: "Dados da questão" },
    { id: "estatisticas", rotulo: "Estatísticas" },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label={`Questão ${q.numero}`} className="flex flex-wrap gap-1 border-b border-line text-sm">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            onClick={() => setAba(a.id)}
            className={`-mb-px cursor-pointer border-b-2 px-3 py-2 ${aba === a.id ? "border-accent font-medium text-fg" : "border-transparent text-muted hover:text-fg"}`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      {aba === "gabarito" && (
        <div className="flex flex-col gap-3">
          <p className="text-muted">{q.comentario}</p>
          {q.justificativas && (
            <ul className="flex flex-col gap-2 text-[14px] text-muted">
              {q.alternativas.map((a) => (
                <li key={a.letra} className={a.letra === q.gabarito ? "text-ok" : undefined}>
                  <span className="font-semibold">{a.letra}</span> {a.texto}
                  <br />
                  <span className="text-[13px]">{q.justificativas?.[a.letra]}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {aba === "detalhes" && (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Matéria</dt>
            <dd>{q.materia}</dd>
          </div>
          {q.assunto && (
            <div>
              <dt className="text-muted">Assunto (item {q.assunto.itemEdital} do edital)</dt>
              <dd>{q.assunto.nome}</dd>
            </div>
          )}
          {q.topico && (
            <div>
              <dt className="text-muted">Tópico</dt>
              <dd>{q.topico}</dd>
            </div>
          )}
          {q.dificuldade && (
            <div>
              <dt className="text-muted">Dificuldade</dt>
              <dd>{NOMES_DIFICULDADE[q.dificuldade]}</dd>
            </div>
          )}
          {q.habilidade && (
            <div>
              <dt className="text-muted">Habilidade cobrada</dt>
              <dd>{NOMES_HABILIDADE[q.habilidade]}</dd>
            </div>
          )}
          <div>
            <dt className="text-muted">Banca</dt>
            <dd>{simulado.banca} (questão inédita no estilo da banca)</dd>
          </div>
          {q.referencias && q.referencias.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="text-muted">Fundamentos</dt>
              <dd>{q.referencias.join(" · ")}</dd>
            </div>
          )}
        </dl>
      )}

      {aba === "estatisticas" && (
        <div className="flex flex-col gap-2 text-sm">
          {simulado.participantes >= RANKING_MINIMO ? (
            <p className="text-muted">[Percentual de alunos que marcou cada alternativa.]</p>
          ) : (
            <>
              <p>
                As estatísticas da questão (quantos acertaram e qual alternativa cada um marcou) abrem quando o simulado
                tiver {RANKING_MINIMO} participantes.
              </p>
              <p className="text-muted tabular-nums">
                {simulado.participantes} de {RANKING_MINIMO} até agora.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
