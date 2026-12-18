"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Botao } from "@/components/ui";
import type { Letra, Questao, Simulado } from "@/lib/dados";
import { apagarTentativa, lerTentativa, salvarTentativa, type Tentativa } from "@/lib/tentativa";
import { descartarTentativa, entregarTentativa, salvarRespostas, type RespostaParaSalvar } from "./acoes";

type QuestaoProva = Pick<Questao, "id" | "numero" | "materia" | "enunciado" | "alternativas" | "textoBase">;

/** Com banco: a tentativa vem do servidor e as respostas são salvas no Supabase. */
type ProvaBanco = { tentativaId: string; tentativa: Tentativa };

/** Intervalo entre os salvamentos automáticos no banco. */
const SALVAR_A_CADA_MS = 15000;

function formatarTempo(seg: number) {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = seg % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function Prova({ simulado, questoes, banco }: { simulado: Simulado; questoes: QuestaoProva[]; banco?: ProvaBanco }) {
  const router = useRouter();
  const total = questoes.length;

  // Blocos de matérias na ordem da prova, para dividir o cartão-resposta.
  const materias = useMemo(() => {
    const lista: { nome: string; inicio: number; fim: number }[] = [];
    questoes.forEach((qq, i) => {
      const ultima = lista[lista.length - 1];
      if (ultima && ultima.nome === qq.materia) ultima.fim = i;
      else lista.push({ nome: qq.materia, inicio: i, fim: i });
    });
    return lista;
  }, [questoes]);

  const [tentativa, setTentativa] = useState<Tentativa | null>(null);
  const [entregando, setEntregando] = useState(false);
  const [erroEntrega, setErroEntrega] = useState<string | null>(null);
  // Cópia da tentativa para os salvamentos no banco (fora do ciclo de render).
  const tentativaRef = useRef<Tentativa | null>(null);
  const [atual, setAtual] = useState(0);
  const [agora, setAgora] = useState<number | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  // Confirmação de saída: voltar do navegador ou links para fora no meio da prova.
  const dialogoSair = useRef<HTMLDialogElement>(null);
  const destinoSaida = useRef<"voltar" | string>("voltar");
  const saidaLiberada = useRef(false);
  // Tentativa descartada ao sair: nada mais é salvo (nem no navegador, nem no banco).
  const descartada = useRef(false);
  const enunciadoRef = useRef<HTMLHeadingElement>(null);
  // Cronometragem por questão: soma o tempo da questão na tela enquanto a aba está visível.
  const questaoNaTela = useRef(questoes[0].numero);
  const ultimoRegistro = useRef<number | null>(null);


  const atualizar = useCallback(
    (fn: (t: Tentativa) => Tentativa) => {
      setTentativa((anterior) => {
        if (!anterior) return anterior;
        const nova = fn(anterior);
        if (!banco && !descartada.current) salvarTentativa(simulado.id, nova);
        tentativaRef.current = nova;
        return nova;
      });
    },
    [simulado.id, banco],
  );

  /** Monta a lista de respostas para o banco (todas as questões com resposta, revisão ou tempo). */
  const paraSalvar = useCallback((): RespostaParaSalvar[] => {
    const t = tentativaRef.current;
    if (!t) return [];
    return questoes
      .filter((q) => q.id && (t.respostas[q.numero] != null || t.revisar.includes(q.numero) || t.tempos?.[q.numero]))
      .map((q) => ({
        questao_id: q.id!,
        letra: t.respostas[q.numero] ?? null,
        revisar: t.revisar.includes(q.numero),
        tempo_seg: Math.round((t.tempos?.[q.numero] ?? 0) / 1000),
      }));
  }, [questoes]);

  /** Soma à questão na tela o tempo desde o último registro (nada enquanto a aba está oculta). */
  const registrarTempo = useCallback(() => {
    const agoraMs = Date.now();
    const desde = ultimoRegistro.current;
    ultimoRegistro.current = document.hidden ? null : agoraMs;
    if (desde == null || agoraMs <= desde) return;
    const numero = questaoNaTela.current;
    atualizar((t) => ({ ...t, tempos: { ...t.tempos, [numero]: (t.tempos?.[numero] ?? 0) + (agoraMs - desde) } }));
  }, [atualizar]);

  // Carrega (ou começa) a tentativa salva no navegador.
  useEffect(() => {
    let t: Tentativa;
    if (banco) {
      t = banco.tentativa;
    } else {
      const salva = lerTentativa(simulado.id);
      t = salva && !salva.entregueEm ? salva : { inicio: Date.now(), respostas: {}, revisar: [] };
      salvarTentativa(simulado.id, t);
    }
    tentativaRef.current = t;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- estado só existe no navegador
    setTentativa(t);
    setAgora(Date.now());
    ultimoRegistro.current = document.hidden ? null : Date.now();
    const relogio = setInterval(() => {
      registrarTempo();
      setAgora(Date.now());
    }, 1000);
    // Com banco: salva de tempos em tempos e quando a aba fica oculta.
    const salvarNoBanco = () => {
      if (banco && !descartada.current) void salvarRespostas(banco.tentativaId, paraSalvar());
    };
    const autosave = banco ? setInterval(salvarNoBanco, SALVAR_A_CADA_MS) : undefined;
    const aoMudarVisibilidade = () => {
      if (document.hidden) {
        registrarTempo();
        salvarNoBanco();
      } else ultimoRegistro.current = Date.now();
    };
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => {
      clearInterval(relogio);
      clearInterval(autosave);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    };
  }, [simulado.id, registrarTempo, banco, paraSalvar]);

  // Bloqueio contra sair sem querer: o botão Voltar abre a confirmação e fechar/recarregar a aba pede confirmação do navegador.
  useEffect(() => {
    // Entrada extra no histórico: o Voltar consome ela e fica na prova.
    window.history.pushState(null, "", window.location.href);
    const aoVoltar = () => {
      if (saidaLiberada.current) return;
      window.history.pushState(null, "", window.location.href);
      destinoSaida.current = "voltar";
      if (!dialogoSair.current?.open) dialogoSair.current?.showModal();
    };
    const aoFecharAba = (e: BeforeUnloadEvent) => {
      if (saidaLiberada.current) return;
      e.preventDefault();
    };
    window.addEventListener("popstate", aoVoltar);
    window.addEventListener("beforeunload", aoFecharAba);
    return () => {
      window.removeEventListener("popstate", aoVoltar);
      window.removeEventListener("beforeunload", aoFecharAba);
    };
  }, []);

  /** Link para fora da prova: pede confirmação antes de navegar. */
  function pedirSaida(e: React.MouseEvent, href: string) {
    e.preventDefault();
    destinoSaida.current = href;
    dialogoSair.current?.showModal();
  }

  /** Sair no meio da prova descarta a tentativa: na volta, o simulado recomeça do zero. */
  async function confirmarSaida() {
    saidaLiberada.current = true;
    descartada.current = true;
    ultimoRegistro.current = null;
    if (banco) await descartarTentativa(banco.tentativaId);
    else apagarTentativa(simulado.id);
    dialogoSair.current?.close();
    // Duas entradas: a extra do bloqueio e a própria prova.
    if (destinoSaida.current === "voltar") window.history.go(-2);
    else router.push(destinoSaida.current);
  }

  const entregar = useCallback(async () => {
    registrarTempo();
    ultimoRegistro.current = null;
    if (banco) {
      // A correção é feita no servidor; só sai da prova se a entrega foi gravada.
      setEntregando(true);
      setErroEntrega(null);
      const r = await entregarTentativa(banco.tentativaId, paraSalvar());
      if ("erro" in r) {
        setEntregando(false);
        setErroEntrega("Não deu para entregar agora. Verifique sua conexão e tente de novo.");
        return;
      }
    }
    // Fecha o modal antes de sair: a página anterior fica guardada oculta e o diálogo aberto bloquearia cliques no resultado.
    saidaLiberada.current = true;
    dialogo.current?.close();
    atualizar((t) => ({ ...t, entregueEm: Date.now() }));
    router.push(`/simulados/${simulado.id}/resultado`);
  }, [atualizar, registrarTempo, router, simulado.id, banco, paraSalvar]);

  // Cronômetro crescente: mede quanto o aluno levou no simulado inteiro.
  const decorrido = tentativa && agora ? Math.max(0, Math.round(((tentativa.entregueEm ?? agora) - tentativa.inicio) / 1000)) : 0;
  const passouDoTempo = decorrido > simulado.duracaoMin * 60;

  function irPara(i: number) {
    const destino = Math.min(total - 1, Math.max(0, i));
    registrarTempo();
    questaoNaTela.current = questoes[destino].numero;
    setAtual(destino);
    enunciadoRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const respostas = tentativa?.respostas ?? {};
  const revisar = tentativa?.revisar ?? [];
  const q = questoes[atual];
  const marcada = respostas[q.numero];
  const emRevisao = revisar.includes(q.numero);
  const respondidas = Object.keys(respostas).length;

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
            <Link href="/painel" aria-label="Meu painel" onClick={(e) => pedirSaida(e, "/painel")}>
              <LogoMark size={26} />
            </Link>
            <nav aria-label="Você está em">
              <ol className="flex flex-wrap items-center gap-2 text-[14px] text-muted">
                <li className="flex items-center gap-2">
                  <Link href="/painel" onClick={(e) => pedirSaida(e, "/painel")} className="hover:text-fg hover:underline">
                    Meu painel
                  </Link>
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
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 font-mono text-[15px] ${passouDoTempo ? "border-warn-fill text-warn" : "border-line text-fg"}`}
              aria-label={`Tempo de prova: ${formatarTempo(decorrido)}`}
              title={`Tempo da prova oficial: ${simulado.duracaoMin / 60}h`}
              role="timer"
            >
              <span aria-hidden="true" className="text-[13px] text-muted">⏱</span>
              {formatarTempo(decorrido)}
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
          {materias.map((m) => (
          <div key={m.inicio} className="flex flex-col gap-1.5">
          <span className="text-xs text-muted">{m.nome}</span>
          <div className="grid grid-cols-6 gap-1.5">
            {questoes.slice(m.inicio, m.fim + 1).map((qq, j) => {
              const i = m.inicio + j;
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
          </div>
          ))}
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
          {erroEntrega && (
            <p role="alert" className="text-sm text-danger">
              {erroEntrega}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2.5">
            <Botao variante="secundario" onClick={() => dialogo.current?.close()}>Continuar a prova</Botao>
            <Botao onClick={entregar} disabled={entregando}>{entregando ? "Entregando…" : "Entregar agora"}</Botao>
          </div>
        </div>
      </dialog>

      <dialog
        ref={dialogoSair}
        aria-labelledby="titulo-sair"
        className="m-auto w-[min(440px,calc(100vw-48px))] rounded-[14px] border border-line bg-surface p-0 text-fg backdrop:bg-black/60"
      >
        <div className="flex flex-col gap-4 p-6">
          <h2 id="titulo-sair" className="text-xl font-bold">Sair da prova?</h2>
          <p className="text-[15px] leading-relaxed text-muted">
            Se você sair agora, <strong className="text-fg">tudo será perdido</strong>: as respostas e o tempo desta
            tentativa são apagados e o simulado recomeça do zero na próxima vez.
          </p>
          <div className="flex flex-wrap justify-end gap-2.5">
            <Botao variante="secundario" onClick={() => void confirmarSaida()}>Sair e perder tudo</Botao>
            <Botao onClick={() => dialogoSair.current?.close()} autoFocus>Continuar a prova</Botao>
          </div>
        </div>
      </dialog>
    </div>
  );
}
