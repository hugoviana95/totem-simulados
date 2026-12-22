"use client";

import { useState } from "react";
import type { Carreira } from "@/lib/dados";

/** O que o menu precisa saber de cada edital/vaga para marcar os órgãos. */
export type ResumoOrgao = { simulados: number; aberto: boolean };

/** Junta, por órgão, quantos simulados há e se algum edital está aberto. */
export function resumirOrgaos(itens: { orgaoId?: string; simulados: number; aberto: boolean }[]) {
  const mapa = new Map<string, ResumoOrgao>();
  for (const i of itens) {
    if (!i.orgaoId) continue;
    const r = mapa.get(i.orgaoId) ?? { simulados: 0, aberto: false };
    mapa.set(i.orgaoId, { simulados: r.simulados + i.simulados, aberto: r.aberto || i.aberto });
  }
  return mapa;
}

/** Carreira que abre primeiro: a de um órgão com simulado; senão, a primeira. */
export function carreiraInicial(carreiras: Carreira[], resumo: Map<string, ResumoOrgao>, orgaoPreferido?: string) {
  const comOrgao = (pred: (id: string) => boolean) => carreiras.find((c) => c.orgaos.some((o) => pred(o.id)))?.id;
  return (
    (orgaoPreferido && comOrgao((id) => id === orgaoPreferido)) ||
    comOrgao((id) => (resumo.get(id)?.simulados ?? 0) > 0) ||
    carreiras[0]?.id ||
    ""
  );
}

/**
 * Um edital/vaga entra na lista se for da carreira (e do órgão) escolhidos.
 * Sem órgão cadastrado, aparece em todas as carreiras, mas não quando um órgão está escolhido.
 */
export function noFiltro(orgaoId: string | undefined, carreira: Carreira | undefined, orgao: string | null) {
  if (orgao) return orgaoId === orgao;
  if (!orgaoId || !carreira) return true;
  return carreira.orgaos.some((o) => o.id === orgaoId);
}

/**
 * Menu de carreiras (PM, Bombeiros, PC, Polícia Penal, PF, PRF) com a grade de todos os órgãos da carreira.
 * Órgão com simulado fica em destaque; com edital aberto, marcado; sem nada, apagado.
 * Clicar num órgão filtra a lista abaixo (clicar de novo tira o filtro).
 */
export function MenuCarreiras({
  carreiras,
  resumo,
  carreira,
  orgao,
  aoTrocarCarreira,
  aoEscolherOrgao,
}: {
  carreiras: Carreira[];
  resumo: Map<string, ResumoOrgao>;
  carreira: string;
  orgao: string | null;
  aoTrocarCarreira: (id: string) => void;
  aoEscolherOrgao: (id: string | null) => void;
}) {
  const atual = carreiras.find((c) => c.id === carreira) ?? carreiras[0];
  const [verTodos, setVerTodos] = useState(false);
  const ativo = (id: string) => {
    const r = resumo.get(id);
    return (r?.simulados ?? 0) > 0 || !!r?.aberto || id === orgao;
  };
  const visiveis = verTodos ? atual.orgaos : atual.orgaos.filter((o) => ativo(o.id));
  const escondidos = atual.orgaos.filter((o) => !ativo(o.id)).length;
  if (!atual) return null;
  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Carreiras" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {carreiras.map((c) => {
          const on = c.id === atual.id;
          const comSimulado = c.orgaos.filter((o) => (resumo.get(o.id)?.simulados ?? 0) > 0).length;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => aoTrocarCarreira(c.id)}
              className={`flex flex-none cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-sm whitespace-nowrap ${on ? "border-fg bg-surface font-semibold text-fg ring-1 ring-fg" : "border-line bg-surface text-muted hover:text-fg"}`}
            >
              {c.nome}
              {comSimulado > 0 && (
                <span className="rounded-full bg-accent px-1.5 text-xs font-semibold text-ink tabular-nums">{comSimulado}</span>
              )}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={atual.nome} className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
        {visiveis.map((o) => {
          const r = resumo.get(o.id);
          const qtd = r?.simulados ?? 0;
          const on = orgao === o.id;
          const estilo = on
            ? "border-fg bg-surface ring-1 ring-fg"
            : qtd > 0 || r?.aberto
              ? "border-line bg-surface hover:border-muted"
              : "border-line bg-surface opacity-60 hover:opacity-100";
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              title={o.nome}
              onClick={() => aoEscolherOrgao(on ? null : o.id)}
              className={`flex cursor-pointer flex-col items-start gap-0.5 rounded-lg border px-3 py-2.5 text-left ${estilo}`}
            >
              <span className="text-sm font-semibold">{o.sigla}</span>
              <span className={`text-xs ${qtd > 0 ? "text-accent-text" : r?.aberto ? "text-ok" : "text-muted"}`}>
                {qtd > 0 ? `${qtd} ${qtd === 1 ? "simulado" : "simulados"}` : r?.aberto ? "edital aberto" : "sem edital"}
              </span>
            </button>
          );
        })}
      </div>
      {escondidos > 0 && (
        <button
          type="button"
          onClick={() => setVerTodos((v) => !v)}
          className="w-fit cursor-pointer rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-line"
        >
          {verTodos ? "Esconder órgãos sem edital" : `Ver todos os órgãos (${escondidos} sem edital)`}
        </button>
      )}
    </div>
  );
}
