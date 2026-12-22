"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { buscar, indice } from "@/lib/busca-concurso";

export type CartaoConcurso = { id: string; orgaoId?: string; orgaoCurto: string; cargo: string; banca: string; uf: string; orgao: string; dataProva: string; situacao: string; temSimulado: boolean };


function linha(c: CartaoConcurso) {
  const prova = c.dataProva !== "a definir" ? `Prova ${c.dataProva.slice(0, 5)}` : c.situacao === "previsto" ? "Pré-edital" : "Prova a definir";
  return [prova, c.banca || "banca a definir", c.temSimulado ? null : "simulado em breve"].filter(Boolean).join(" · ");
}

/** Busca do concurso na página inicial: 6 provas mais próximas (3 no celular) e busca no resto. Nada vem marcado. */
export function BuscaConcurso({ concursos, orgaos = [] }: { concursos: CartaoConcurso[]; orgaos?: { id: string; sigla: string; nome: string; uf: string }[] }) {
  const [busca, setBusca] = useState("");
  const t = busca.trim();
  const indices = useMemo(() => concursos.map((c) => indice(c)), [concursos]);
  const indicesOrgaos = useMemo(() => orgaos.map((o) => indice({ orgaoCurto: o.sigla, orgao: o.nome, cargo: "", banca: "", uf: o.uf, orgaoId: o.id })), [orgaos]);
  const lista = useMemo(() => (t ? buscar(t, indices).map((i) => concursos[i]) : concursos.slice(0, 6)), [t, concursos, indices]);
  return (
    <div className="flex flex-col gap-3">
      <label className="relative">
        <span className="sr-only">Buscar concurso</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Qual concurso você vai fazer? Busque por órgão, cargo ou estado"
          className="h-14 w-full rounded-xl border border-line bg-surface pr-4 pl-12 text-base text-fg placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </label>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((c, i) => (
          <li key={c.id} className={!t && i >= 3 ? "hidden sm:block" : undefined}>
            <Link href={`/prova/${c.id}`} className="flex h-full items-center gap-3.5 rounded-xl border border-line bg-surface p-4 hover:border-muted">
              <span className="flex size-12 flex-none items-center justify-center rounded-lg border border-dashed border-line text-[11px] font-bold">{c.orgaoCurto}</span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold">{c.orgaoCurto} · {c.cargo}</span>
                <span className="truncate text-sm text-muted tabular-nums">{linha(c)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {t && lista.length === 0 && (() => {
        const o = buscar(t, indicesOrgaos).map((i) => orgaos[i])[0];
        return o ? <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">A {o.nome} ainda não tem concurso aqui no site.</p> : null;
      })()}
      <p className="text-sm text-muted">
        {lista.length === 0 ? "Nenhum concurso encontrado. " : t ? "" : "Mostramos as provas mais próximas. Não achou? Busque acima ou "}
        <a href="mailto:contato@totemsimulados.com.br?subject=Pedido%20de%20concurso" className="underline hover:text-fg">
          {lista.length === 0 || t ? "Peça seu concurso" : "peça seu concurso"}
        </a>
        .
      </p>
    </div>
  );
}
