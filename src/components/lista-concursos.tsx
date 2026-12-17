"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Etiqueta } from "./ui";
import { CARREIRAS, EDITAIS, buscarEditais, type Carreira } from "@/lib/dados";

type Aba = "todos" | "aberto" | "previsto";
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "aberto", rotulo: "Edital aberto" },
  { id: "previsto", rotulo: "Edital previsto" },
];

/** Catálogo de concursos com abas de situação, filtro por carreira e busca. */
export function ListaConcursos({ termoInicial = "" }: { termoInicial?: string }) {
  const [aba, setAba] = useState<Aba>("todos");
  const [carreira, setCarreira] = useState<Carreira | null>(null);
  const [termo, setTermo] = useState(termoInicial);

  const lista = useMemo(
    () =>
      buscarEditais(termo).filter(
        (e) => (aba === "todos" || e.situacao === aba) && (!carreira || e.carreira === carreira),
      ),
    [aba, carreira, termo],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div role="tablist" aria-label="Situação do edital" className="flex gap-1 rounded-lg border border-line p-1 text-sm">
          {ABAS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={aba === a.id}
              onClick={() => setAba(a.id)}
              className={`cursor-pointer rounded-md px-3.5 py-2 ${aba === a.id ? "bg-accent-soft font-medium text-accent-text" : "text-muted hover:text-fg"}`}
            >
              {a.rotulo} <span className="tabular-nums">({EDITAIS.filter((e) => a.id === "todos" || e.situacao === a.id).length})</span>
            </button>
          ))}
        </div>
        <label className="flex w-full flex-col gap-1.5 text-sm sm:w-[320px]">
          <span className="sr-only">Filtrar concursos</span>
          <input
            type="search"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Filtrar concursos"
            className="h-11 rounded-lg border border-line bg-surface px-3.5 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </label>
      </div>

      <div role="group" aria-label="Carreira" className="flex flex-wrap gap-2">
        {[null, ...CARREIRAS].map((c) => {
          const on = carreira === c;
          return (
            <button
              key={c ?? "todas"}
              type="button"
              aria-pressed={on}
              onClick={() => setCarreira(c)}
              className={`cursor-pointer rounded-full border px-3.5 py-2 text-sm ${on ? "border-accent bg-accent-soft font-medium text-accent-text" : "border-line text-muted hover:text-fg"}`}
            >
              {c ?? "Todas as carreiras"}
            </button>
          );
        })}
      </div>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {lista.map((e) => (
          <li key={e.id}>
            <Link
              href={`/concursos/${e.id}`}
              className="flex h-full flex-col gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs tracking-[0.06em] text-muted uppercase">{e.carreira}</span>
                {e.situacao === "aberto" ? <Etiqueta tom="ok">EDITAL ABERTO</Etiqueta> : <Etiqueta tom="warn">PREVISTO</Etiqueta>}
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="text-lg leading-snug font-semibold">{e.orgao}</h3>
                <span className="text-muted">{e.cargo}</span>
              </div>
              <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-4 text-sm">
                <div>
                  <dt className="text-xs text-muted">Banca</dt>
                  <dd className="font-medium">{e.banca}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Prova</dt>
                  <dd className="font-medium tabular-nums">{e.dataProva}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Simulados</dt>
                  <dd className="font-medium tabular-nums">{e.simulados.length || "em breve"}</dd>
                </div>
              </dl>
              <span className="text-sm font-medium text-accent-text">Ver concurso →</span>
            </Link>
          </li>
        ))}
      </ul>
      {lista.length === 0 && (
        <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
          Nenhum concurso com esses filtros.{" "}
          <Link href="/entrar?cadastro=1" className="text-accent-text underline underline-offset-2">
            Crie sua conta e peça o seu
          </Link>{" "}
          que a gente avisa quando sair.
        </p>
      )}
    </div>
  );
}
