"use client";

import { useRef, useState } from "react";
import type { Trecho } from "@/lib/anotacoes";

export type Ferramenta = "grifar" | "caneta" | "borracha" | null;

/**
 * Texto que pode ser grifado. O bloco é marcado com data-grifo para que a seleção
 * do aluno seja convertida em posições de caractere (ver trechosDaSelecao).
 */
export function TextoGrifavel({
  id,
  texto,
  trechos = [],
  removivel,
  aoRemover,
}: {
  id: string;
  texto: string;
  trechos?: Trecho[];
  removivel: boolean;
  aoRemover: (indice: number) => void;
}) {
  if (trechos.length === 0) return <span data-grifo={id}>{texto}</span>;
  const partes: React.ReactNode[] = [];
  let pos = 0;
  trechos.forEach((t, i) => {
    if (t.inicio > pos) partes.push(texto.slice(pos, t.inicio));
    partes.push(
      <mark
        key={i}
        className={`grifo ${removivel ? "cursor-pointer" : ""}`}
        title={removivel ? "Clique para tirar o grifo" : undefined}
        onClick={
          removivel
            ? (e) => {
                e.stopPropagation();
                aoRemover(i);
              }
            : undefined
        }
      >
        {texto.slice(t.inicio, t.fim)}
      </mark>,
    );
    pos = t.fim;
  });
  if (pos < texto.length) partes.push(texto.slice(pos));
  return <span data-grifo={id}>{partes}</span>;
}

/** Posição (em caracteres) de um ponto da seleção dentro do bloco. */
function posicaoNoBloco(bloco: Element, no: Node, deslocamento: number) {
  const r = document.createRange();
  r.selectNodeContents(bloco);
  r.setEnd(no, deslocamento);
  return r.toString().length;
}

/** Converte a seleção atual em trechos por bloco grifável dentro de `raiz`. */
export function trechosDaSelecao(raiz: HTMLElement): { bloco: string; trecho: Trecho }[] {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return [];
  const range = sel.getRangeAt(0);
  const saida: { bloco: string; trecho: Trecho }[] = [];
  raiz.querySelectorAll<HTMLElement>("[data-grifo]").forEach((bloco) => {
    if (!range.intersectsNode(bloco)) return;
    const total = bloco.textContent?.length ?? 0;
    const inicio = bloco.contains(range.startContainer) ? posicaoNoBloco(bloco, range.startContainer, range.startOffset) : 0;
    const fim = bloco.contains(range.endContainer) ? posicaoNoBloco(bloco, range.endContainer, range.endOffset) : total;
    if (fim > inicio) saida.push({ bloco: bloco.dataset.grifo!, trecho: { inicio, fim } });
  });
  return saida;
}

const caminho = (p: number[]) =>
  p.length <= 2
    ? `M${p[0]} ${p[1]}l0.01 0`
    : p.reduce((d, v, i) => d + (i % 2 === 0 ? `${i === 0 ? "M" : " L"}${v}` : ` ${v}`), "");

/**
 * Camada de caneta sobre toda a página da prova (inclusive as laterais). Com a caneta, desenha com
 * mouse, dedo ou caneta stylus; com a borracha, toca/passa sobre um traço para apagá-lo.
 * O x de cada ponto é medido a partir do centro da camada: como o conteúdo é centralizado,
 * os traços continuam no mesmo lugar do texto se a janela mudar de largura.
 */
export function CamadaCaneta({
  tracos,
  ferramenta,
  aoDesenhar,
  aoApagar,
}: {
  tracos: number[][];
  ferramenta: Ferramenta;
  aoDesenhar: (traco: number[]) => void;
  aoApagar: (indice: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [atual, setAtual] = useState<number[] | null>(null);
  const desenhando = ferramenta === "caneta";
  const apagando = ferramenta === "borracha";

  function ponto(e: React.PointerEvent) {
    const r = svg.current!.getBoundingClientRect();
    return [Math.round((e.clientX - r.left - r.width / 2) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10];
  }

  return (
    <svg
      ref={svg}
      aria-hidden="true"
      className={`absolute inset-0 z-[1] h-full w-full overflow-visible ${desenhando ? "cursor-crosshair touch-none" : "pointer-events-none"}`}
      onPointerDown={
        desenhando
          ? (e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setAtual(ponto(e));
            }
          : undefined
      }
      onPointerMove={desenhando ? (e) => atual && setAtual([...atual, ...ponto(e)]) : undefined}
      onPointerUp={
        desenhando
          ? () => {
              if (atual) aoDesenhar(atual);
              setAtual(null);
            }
          : undefined
      }
      onPointerCancel={() => setAtual(null)}
    >
      <svg x="50%" overflow="visible">
      {tracos.map((t, i) => (
        <g key={i}>
          <path d={caminho(t)} className="caneta-traco" />
          {apagando && (
            <path
              d={caminho(t)}
              className="cursor-pointer"
              stroke="transparent"
              strokeWidth={18}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ pointerEvents: "stroke" }}
              onPointerDown={(e) => {
                e.preventDefault();
                aoApagar(i);
              }}
              onPointerEnter={(e) => e.buttons === 1 && aoApagar(i)}
            />
          )}
        </g>
      ))}
      {atual && <path d={caminho(atual)} className="caneta-traco" />}
      </svg>
    </svg>
  );
}

const icones = {
  grifar: (
    <path d="m9 11-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />
  ),
  caneta: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />,
  borracha: <path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L11 21M22 21H7M5 11l9 9" />,
};

/** Barra de ferramentas de anotação, acima da questão. */
export function BarraFerramentas({
  ferramenta,
  aoEscolher,
  aoGrifarSelecao,
  aoLimpar,
  temAnotacoes,
}: {
  ferramenta: Ferramenta;
  aoEscolher: (f: Ferramenta) => void;
  /** Grifa a seleção atual, se houver; devolve true quando grifou. */
  aoGrifarSelecao: () => boolean;
  aoLimpar: () => void;
  temAnotacoes: boolean;
}) {
  const botoes: { f: Exclude<Ferramenta, null>; rotulo: string; dica: string }[] = [
    { f: "grifar", rotulo: "Grifar", dica: "Selecione um trecho para grifar. Clique num grifo para tirá-lo." },
    { f: "caneta", rotulo: "Caneta", dica: "Escreva ou desenhe sobre a questão." },
    { f: "borracha", rotulo: "Borracha", dica: "Toque num traço de caneta ou num grifo para apagá-lo." },
  ];
  return (
    <div role="toolbar" aria-label="Ferramentas de anotação" className="relative z-[2] flex flex-nowrap items-center gap-1.5">
      {botoes.map(({ f, rotulo, dica }) => {
        const on = ferramenta === f;
        return (
          <button
            key={f}
            type="button"
            aria-pressed={on}
            title={dica}
            // Não tira a seleção de texto ao clicar: "Grifar" com um trecho selecionado grifa na hora.
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              if (f === "grifar" && aoGrifarSelecao()) {
                aoEscolher("grifar");
                return;
              }
              aoEscolher(on ? null : f);
            }}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${on ? "border-accent bg-accent-soft text-fg" : "border-line bg-surface text-muted hover:text-fg"}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              {icones[f]}
            </svg>
            <span className="sr-only sm:not-sr-only">{rotulo}</span>
          </button>
        );
      })}
      {/* Sempre ocupa o espaço (só fica invisível), para o texto não mudar de lugar e os traços não saírem do ponto. */}
      <button
        type="button"
        onClick={aoLimpar}
        disabled={!temAnotacoes}
        aria-hidden={!temAnotacoes}
        tabIndex={temAnotacoes ? 0 : -1}
        title="Apaga grifos, riscos e traços desta questão"
        className={`ml-auto cursor-pointer rounded-lg border border-botao-borda bg-botao px-3 py-2 text-sm font-medium text-muted hover:bg-botao-hover hover:text-fg ${temAnotacoes ? "" : "invisible"}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 sm:hidden" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
        </svg>
        <span className="sr-only sm:not-sr-only">Limpar</span>
      </button>
    </div>
  );
}
