"use client";

import { useState, useTransition } from "react";
import { Botao, Cartao } from "@/components/ui";
import { avaliarSimulado, reportarErro } from "./acoes";
import { TIPOS_ERRO } from "./tipos-erro";

const campo =
  "w-full rounded-lg border border-line bg-bg px-3.5 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none";

export type AvaliacaoInicial = { estrelas: number; comentario: string } | null;

/** Cartão "Avalie este simulado": 1 a 5 estrelas e comentário opcional. Avaliar de novo substitui. */
export function AvaliarSimulado({ simuladoId, inicial }: { simuladoId: string; inicial: AvaliacaoInicial }) {
  const [estrelas, setEstrelas] = useState(inicial?.estrelas ?? 0);
  const [passando, setPassando] = useState(0);
  const [comentario, setComentario] = useState(inicial?.comentario ?? "");
  const [msg, setMsg] = useState<{ ok?: string; erro?: string }>({});
  const [salva, setSalva] = useState(!!inicial);
  const [enviando, iniciar] = useTransition();

  function enviar() {
    if (!estrelas) return setMsg({ erro: "Escolha de 1 a 5 estrelas." });
    iniciar(async () => {
      const r = await avaliarSimulado(simuladoId, estrelas, comentario);
      if (r.erro) setMsg({ erro: r.erro });
      else {
        setMsg({ ok: "Obrigado pela avaliação!" });
        setSalva(true);
      }
    });
  }

  const mostrar = passando || estrelas;
  return (
    <Cartao className="flex flex-col gap-3 p-6">
      <h2 className="text-base font-semibold">{salva ? "Sua avaliação" : "Avalie este simulado"}</h2>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Estrelas" onMouseLeave={() => setPassando(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={estrelas === n}
            aria-label={`${n} estrela${n > 1 ? "s" : ""}`}
            onClick={() => setEstrelas(n)}
            onMouseEnter={() => setPassando(n)}
            className={`cursor-pointer text-[30px] leading-none transition-colors ${n <= mostrar ? "text-warn" : "text-line"}`}
          >
            ★
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Comentário (opcional)
      <textarea
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
        maxLength={500}
        rows={3}
        placeholder="Dificuldade, se parecia a prova da banca, o que melhorar…"
        className={`${campo} font-normal`}
      />
      </label>
      {msg.erro && <p role="alert" className="text-sm text-danger">{msg.erro}</p>}
      {msg.ok && <p role="status" className="text-sm text-ok">{msg.ok}</p>}
      <div>
        <Botao variante="secundario" onClick={enviar} disabled={enviando}>
          {enviando ? "Enviando…" : salva ? "Atualizar avaliação" : "Enviar avaliação"}
        </Botao>
      </div>
    </Cartao>
  );
}

/** Link "Reportar erro" dentro do gabarito comentado de cada questão. */
export function ReportarErro({ questaoId }: { questaoId: string }) {
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; erro?: string }>({});
  const [enviando, iniciar] = useTransition();

  if (msg.ok) return <p role="status" className="text-sm text-ok">{msg.ok}</p>;
  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="cursor-pointer self-start text-sm text-muted underline hover:text-fg">
        Reportar erro nesta questão
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-line bg-bg p-4">
      <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={campo} aria-label="Tipo do problema">
        <option value="">Qual é o problema?</option>
        {Object.entries(TIPOS_ERRO).map(([v, r]) => (
          <option key={v} value={v}>{r}</option>
        ))}
      </select>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        O que está errado (opcional)
      <textarea
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder="Explique rapidamente"
        className={`${campo} font-normal`}
      />
      </label>
      {msg.erro && <p role="alert" className="text-sm text-danger">{msg.erro}</p>}
      <div className="flex gap-2">
        <Botao
          variante="secundario"
          disabled={enviando}
          onClick={() => {
            if (!tipo) return setMsg({ erro: "Escolha o tipo do problema." });
            iniciar(async () => {
              const r = await reportarErro(questaoId, tipo, descricao);
              setMsg(r.erro ? { erro: r.erro } : { ok: "Recebemos seu reporte. Obrigado!" });
            });
          }}
        >
          {enviando ? "Enviando…" : "Enviar"}
        </Botao>
        <Botao variante="fantasma" onClick={() => setAberto(false)}>Cancelar</Botao>
      </div>
    </div>
  );
}
