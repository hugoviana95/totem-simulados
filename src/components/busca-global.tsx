"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { buscarEditais } from "@/lib/dados";

/**
 * Busca do topo: concurso, cargo, banca, estado ou matéria.
 * Mostra sugestões enquanto digita; Enter leva para /concursos?q=.
 */
export function BuscaGlobal({ className = "" }: { className?: string }) {
  const [termo, setTermo] = useState("");
  const [aberta, setAberta] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const router = useRouter();
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);

  const sugestoes = useMemo(() => (termo.trim() ? buscarEditais(termo).slice(0, 6) : []), [termo]);
  const mostrar = aberta && termo.trim().length > 0;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const escolhida = ativo >= 0 ? sugestoes[ativo] : undefined;
    setAberta(false);
    router.push(escolhida ? `/concursos/${escolhida.id}` : `/concursos?q=${encodeURIComponent(termo.trim())}`);
  }

  function teclas(e: React.KeyboardEvent) {
    if (!mostrar) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAtivo((a) => Math.min(sugestoes.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAtivo((a) => Math.max(-1, a - 1));
    } else if (e.key === "Escape") {
      setAberta(false);
    }
  }

  return (
    <div
      ref={caixa}
      className={`relative ${className}`}
      onBlur={(e) => {
        if (!caixa.current?.contains(e.relatedTarget as Node)) setAberta(false);
      }}
    >
      <form role="search" onSubmit={enviar}>
        <label htmlFor={`${id}-q`} className="sr-only">
          Buscar concurso, banca ou matéria
        </label>
        <svg aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id={`${id}-q`}
          type="search"
          value={termo}
          autoComplete="off"
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={`${id}-lista`}
          aria-activedescendant={ativo >= 0 ? `${id}-op-${ativo}` : undefined}
          onChange={(e) => {
            setTermo(e.target.value);
            setAberta(true);
            setAtivo(-1);
          }}
          onFocus={() => setAberta(true)}
          onKeyDown={teclas}
          placeholder="Buscar concurso, banca ou matéria"
          className="h-11 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </form>
      {mostrar && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          className="absolute top-12 right-0 left-0 z-20 overflow-hidden rounded-lg border border-line bg-surface shadow-lg"
        >
          {sugestoes.map((e, i) => (
            <li key={e.id} id={`${id}-op-${i}`} role="option" aria-selected={i === ativo}>
              <Link
                href={`/concursos/${e.id}`}
                onClick={() => setAberta(false)}
                className={`flex flex-col gap-0.5 px-3.5 py-2.5 text-sm ${i === ativo ? "bg-accent-soft" : "hover:bg-bg"}`}
              >
                <span className="font-medium">
                  {e.orgaoCurto} · {e.cargo}
                </span>
                <span className="text-xs text-muted">
                  {e.banca} · {e.uf} · {e.situacao === "aberto" ? "edital aberto" : "edital previsto"}
                </span>
              </Link>
            </li>
          ))}
          {sugestoes.length === 0 && (
            <li className="px-3.5 py-3 text-sm text-muted">Nenhum concurso encontrado.</li>
          )}
          <li className="border-t border-line">
            <Link
              href={`/concursos?q=${encodeURIComponent(termo.trim())}`}
              onClick={() => setAberta(false)}
              className="block px-3.5 py-2.5 text-sm text-accent-text hover:bg-bg"
            >
              Ver todos os resultados
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}
