"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Botao } from "@/components/ui";
import type { Letra, Questao, Simulado } from "@/lib/dados";
import { lerTentativa, salvarTentativa, type Tentativa } from "@/lib/tentativa";

type QuestaoProva = Pick<Questao, "numero" | "materia" | "enunciado" | "alternativas" | "textoBase">;

function formatarTempo(seg: number) {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = seg % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function Prova({ simulado, questoes }: { simulado: Simulado; questoes: QuestaoProva[] }) {
  const router = useRouter();
  const total = questoes.length;
  const duracao = simulado.duracaoMin * 60;

  const [tentativa, setTentativa] = useState<Tentativa | null>(null);
  const [atual, setAtual] = useState(0);
  const [agora, setAgora] = useState<number | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const enunciadoRef = useRef<HTMLHeadingElement>(null);

  // Carrega (ou começa) a tentativa salva no navegador.
  useEffect(() => {
    const salva = lerTentativa(simulado.id);
    const t = salva && !salva.entregueEm ? salva : { inicio: Date.now(), respostas: {}, revisar: [] };
    salvarTentativa(simulado.id, t);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- estado só existe no navegador
    setTentativa(t);
    setAgora(Date.now());
    const relogio = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(relogio);
  }, [simulado.id]);

  const atualizar = useCallback(
    (fn: (t: Tentativa) => Tentativa) => {
      setTentativa((anterior) => {
        if (!anterior) return anterior;
        const nova = fn(anterior);
        salvarTentativa(simulado.id, nova);
        return nova;
      });
    },
    [simulado.id],
  );

  const entregar = useCallback(() => {
    atualizar((t) => ({ ...t, entregueEm: Date.now() }));
    router.push(`/simulados/${simulado.id}/resultado`);
  }, [atualizar, router, simulado.id]);

  const restante = tentativa && agora ? Math.max(0, Math.round(duracao - (agora - tentativa.inicio) / 1000)) : duracao;

  // Tempo esgotado: entrega automática.
  useEffect(() => {
    if (!tentativa || !agora || restante > 0 || tentativa.entregueEm) return;
    const t = setTimeout(entregar, 0);
    return () => clearTimeout(t);
  }, [restante, tentativa, agora, entregar]);

  function irPara(i: number) {
    setAtual(Math.min(total - 1, Math.max(0, i)));
    enunciadoRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const respostas = tentativa?.respostas ?? {};
  const revisar = tentativa?.revisar ?? [];
  const q = questoes[atual];
  const marcada = respostas[q.numero];
  const emRevisao = revisar.includes(q.numero);
  const respondidas = Object.keys(respostas).length;
  const pouco = restante < 15 * 60;

  function responder(letra: Letra) {
    atualizar((t) => {
      const r = { ...t.respostas };
      if (r[q.numero] === letra) delete r[q.numero];
      else r[q.numero] = letra;
      return { ...t, respostas: r };
    });
  }

  function alternarRevisao() {
    atualizar((t) => ({
      ...t,
      revisar: t.revisar.includes(q.numero) ? t.revisar.filter((n) => n !== q.numero) : [...t.revisar, q.numero],
    }));
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <Link href="/painel" aria-label="Meu painel">
              <LogoMark size={26} />
            </Link>
            <nav aria-label="Você está em">
              <ol className="flex flex-wrap items-center gap-2 text-[14px] text-muted">
                <li className="flex items-center gap-2">
                  <Link href="/painel" className="hover:text-fg hover:underline">Meu painel</Link>
                  <span aria-hidden="true" className="text-line">/</span>
                </li>
                <li aria-current="page" className="font-semibold text-fg">
                  {simulado.concursoCurto} · {simulado.titulo}
                </li>
              </ol>
            </nav>
          </div>
          <div className="flex items-center gap-2.5">
            <span
              className={`rounded-lg border px-3.5 py-2.5 font-mono text-[15px] text-warn ${pouco ? "border-warn-fill bg-warn-soft" : "border-warn-fill"}`}
              aria-label={`Tempo restante: ${formatarTempo(restante)}`}
              role="timer"
            >
              {formatarTempo(restante)}
            </span>
            <ThemeToggle />
            <Botao onClick={() => dialogo.current?.showModal()}>Entregar</Botao>
          </div>
        </div>
        <div className="h-[3px] bg-line" aria-hidden="true">
          <div className="h-[3px] bg-accent transition-[width]" style={{ width: `${(respondidas / total) * 100}%` }} />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1120px] flex-wrap items-start gap-8 px-6 pt-10 pb-16">
        <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-5" aria-labelledby="enunciado">
          <div className="flex justify-between font-mono text-[13px] text-muted">
            <span>
              Questão {String(q.numero).padStart(2, "0")} de {total}
            </span>
            <span>{q.materia}</span>
          </div>
          {q.textoBase && (
            <details open className="rounded-xl border border-line bg-surface">
              <summary className="cursor-pointer px-5 py-3 text-[15px] font-semibold">{q.textoBase.titulo}</summary>
              <div className="flex flex-col gap-3 border-t border-line px-5 py-4 text-[15px] leading-[1.7] whitespace-pre-line">
                {q.textoBase.conteudo.split("\n\n").map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                <p className="text-[13px] text-muted">{q.textoBase.fonte}</p>
              </div>
            </details>
          )}
          <h1 id="enunciado" ref={enunciadoRef} tabIndex={-1} className="text-lg leading-[1.7] font-normal whitespace-pre-line outline-none">
            {q.enunciado}
          </h1>

          <div role="radiogroup" aria-labelledby="enunciado" className="flex flex-col gap-2.5">
            {q.alternativas.map((a) => {
              const on = marcada === a.letra;
              return (
                <button
                  key={a.letra}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => responder(a.letra)}
                  className={`flex min-h-[52px] cursor-pointer items-center gap-3.5 rounded-[10px] border px-4 py-3 text-left text-base text-fg ${on ? "border-accent bg-accent-soft" : "border-line hover:border-muted"}`}
                >
                  <span
                    className={`flex h-7 w-7 flex-none items-center justify-center rounded-md font-mono text-[13px] font-semibold ${on ? "bg-accent text-ink" : "bg-line text-fg"}`}
                  >
                    {a.letra}
                  </span>
                  <span>{a.texto}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 items-center gap-3 sm:flex sm:justify-between">
            <Botao variante="secundario" onClick={() => irPara(atual - 1)} disabled={atual === 0} className="py-[13px] text-[15px]">
              ← Anterior
            </Botao>
            <button
              type="button"
              onClick={alternarRevisao}
              aria-pressed={emRevisao}
              className={`order-last col-span-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-[11px] text-sm font-medium sm:order-none ${emRevisao ? "bg-warn-soft text-warn" : "text-muted hover:text-fg"}`}
            >
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${emRevisao ? "bg-warn-fill" : "border border-current"}`} />
              {emRevisao ? "Marcada para revisar" : "Marcar para revisar"}
            </button>
            <Botao
              variante="secundario"
              onClick={() => irPara(atual + 1)}
              disabled={atual === total - 1}
              className="bg-surface py-[13px] text-[15px]"
            >
              Próxima →
            </Botao>
          </div>
        </section>

        <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-3.5 rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-24" aria-label="Cartão-resposta">
          <div className="flex justify-between text-sm">
            <strong>Cartão-resposta</strong>
            <span className="font-mono text-muted">
              {respondidas}/{total}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {questoes.map((qq, i) => {
              const feita = respostas[qq.numero] != null;
              const rev = revisar.includes(qq.numero);
              const cur = i === atual;
              return (
                <button
                  key={qq.numero}
                  type="button"
                  onClick={() => irPara(i)}
                  aria-label={`Questão ${qq.numero}${feita ? `, respondida ${respostas[qq.numero]}` : ""}${rev ? ", para revisar" : ""}`}
                  aria-current={cur ? "step" : undefined}
                  className={`relative h-9 cursor-pointer rounded-md border p-0 font-mono text-xs ${feita ? "border-accent bg-accent text-ink" : "text-muted"} ${cur ? "border-fg! ring-1 ring-fg" : feita ? "" : "border-line"}`}
                >
                  {qq.numero}
                  {rev && <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-warn-fill" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3.5 font-mono text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-accent" />respondida</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] border border-fg" />atual</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-warn-fill" />revisar</span>
          </div>
        </aside>
      </main>

      <dialog
        ref={dialogo}
        aria-labelledby="titulo-entregar"
        className="m-auto w-[min(440px,calc(100vw-48px))] rounded-[14px] border border-line bg-surface p-0 text-fg backdrop:bg-black/60"
      >
        <div className="flex flex-col gap-4 p-6">
          <h2 id="titulo-entregar" className="text-xl font-bold">Entregar o simulado?</h2>
          <p className="text-[15px] leading-relaxed text-muted">
            Você respondeu <strong className="text-fg">{respondidas} de {total}</strong> questões
            {total - respondidas > 0 && (
              <>
                {" "}e deixou <strong className="text-warn">{total - respondidas} em branco</strong>
              </>
            )}
            {revisar.length > 0 && <>, com {revisar.length} marcada(s) para revisar</>}. Depois de entregar, não dá para
            mudar as respostas.
          </p>
          <div className="flex flex-wrap justify-end gap-2.5">
            <Botao variante="secundario" onClick={() => dialogo.current?.close()}>Continuar a prova</Botao>
            <Botao onClick={entregar}>Entregar agora</Botao>
          </div>
        </div>
      </dialog>
    </div>
  );
}
