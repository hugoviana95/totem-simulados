"use client";

import { ChevronRight, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/shadcn/button";
import { Card } from "@/components/shadcn/card";
import { Input } from "@/components/shadcn/input";
import { buscar, indice } from "@/lib/busca-concurso";
import { rotuloStatus, type Edital } from "@/lib/dados";

/**
 * Fotos das carreiras (WebP feito dos banners originais, 1072×130, com a foto à esquerda).
 * Servidas sem o otimizador: ele reduz pela largura (640×78) e a foto ficava esticada e borrada.
 */
export const FOTOS: Record<string, string> = {
  pm: "/carreiras/pm.webp",
  bombeiros: "/carreiras/bombeiros.webp",
  pc: "/carreiras/pc.webp",
  penal: "/carreiras/penal.webp",
  pf: "/carreiras/pf.webp",
  prf: "/carreiras/prf.webp",
};

const DATA = /^\d{2}\/\d{2}\/\d{4}$/;
const ORDEM_STATUS: Record<string, number> = { edital_publicado: 0, banca_contratada: 1, autorizado: 2 };
const chaveData = (d: string) => d.split("/").reverse().join("");

/** Com data de prova primeiro (da mais perto), depois edital publicado, banca contratada e autorizado. */
export function ordenarConcursos(lista: Edital[]) {
  return [...lista].sort((a, b) => {
    const da = DATA.test(a.dataProva), db = DATA.test(b.dataProva);
    if (da && db) return chaveData(a.dataProva).localeCompare(chaveData(b.dataProva));
    if (da !== db) return da ? -1 : 1;
    return (ORDEM_STATUS[a.status ?? ""] ?? 3) - (ORDEM_STATUS[b.status ?? ""] ?? 3);
  });
}

/** Linha do concurso: bandeira do estado (Brasil nos federais), órgão · cargo, data da prova ou situação. */
function Linha({ e }: { e: Edital }) {
  const data = DATA.test(e.dataProva);
  return (
    <li className="border-b border-line last:border-b-0">
      <Link
        href={`/prova/${e.id}`}
        className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-line focus-visible:bg-line focus-visible:outline-none sm:px-5"
      >
        <Image
          src={`/bandeiras/${e.uf ? e.uf.toLowerCase() : "br"}.svg`}
          alt=""
          width={24}
          height={17}
          unoptimized
          className="h-[17px] w-6 flex-none rounded-[3px] object-cover ring-1 ring-line"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
          <span className="min-w-0 flex-1 text-base">
            <span className="font-semibold">{e.orgaoCurto}</span>
            <span className="text-muted"> · </span>
            {e.cargo}
          </span>
          <span className={`flex-none text-sm tabular-nums sm:text-right ${data ? "text-fg" : "text-muted"}`}>
            {data ? <><span className="text-muted sm:hidden">Prova em </span>{e.dataProva}</> : rotuloStatus(e)}
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="size-4 flex-none text-faint" />
      </Link>
    </li>
  );
}

export function ListaConcursos({ lista, vazio }: { lista: Edital[]; vazio: string }) {
  if (!lista.length) return <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">{vazio}</p>;
  return (
    <Card className="carreiras-surge gap-0 overflow-hidden rounded-2xl border-line bg-surface py-0 shadow-none">
      <ul>
        {ordenarConcursos(lista).map((e) => (
          <Linha key={e.id} e={e} />
        ))}
      </ul>
    </Card>
  );
}

type Cartao = { id: string; nome: string; qtd: number };

/** Primeiro passo: só as fotos das carreiras. A busca acha o concurso direto, sem passar pela carreira. */
export function CartoesCarreiras({ carreiras, editais }: { carreiras: Cartao[]; editais: Edital[] }) {
  const [aberta, setAberta] = useState(false);
  const [busca, setBusca] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  const indices = useMemo(() => editais.map((e) => indice(e)), [editais]);
  const t = busca.trim();
  const achados = t ? buscar(t, indices).map((i) => editais[i]) : [];
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">Todas as carreiras</h1>
        {!aberta && (
          <Button
            variant="outline"
            size="icon"
            aria-label="Buscar concurso"
            title="Buscar concurso"
            className="size-10 rounded-lg border-line bg-surface hover:bg-line"
            onClick={() => {
              setAberta(true);
              requestAnimationFrame(() => campo.current?.focus());
            }}
          >
            <Search aria-hidden="true" />
          </Button>
        )}
      </div>
      {aberta && (
        <div className="carreiras-surge relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <Input
            ref={campo}
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && (setBusca(""), setAberta(false))}
            placeholder="Buscar cargo, órgão ou estado"
            aria-label="Buscar concurso"
            className="h-12 rounded-xl border-line bg-surface pr-12 pl-10 text-base shadow-none md:text-base dark:bg-surface"
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Fechar busca"
            className="absolute top-1/2 right-1.5 size-9 -translate-y-1/2 rounded-lg hover:bg-line"
            onClick={() => {
              setBusca("");
              setAberta(false);
            }}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
      {t ? (
        <ListaConcursos key={t} lista={achados} vazio="Nenhum concurso encontrado. Tente o órgão, o cargo ou o estado." />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {carreiras.map((c, i) => (
            <li key={c.id} className="carreiras-surge" style={{ animationDelay: `${i * 40}ms` }}>
              <Link
                href={`/simulados?carreira=${c.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-muted focus-visible:ring-2 focus-visible:ring-grafico focus-visible:outline-none"
              >
                <span className="relative block aspect-[5/2] overflow-hidden bg-line">
                  {FOTOS[c.id] && (
                    <Image
                      src={FOTOS[c.id]}
                      alt=""
                      fill
                      unoptimized
                      className="object-cover object-left transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  )}
                </span>
                <span className="flex flex-col gap-0.5 px-4 py-3">
                  <span className="text-base font-semibold">{c.nome}</span>
                  <span className="text-sm text-muted tabular-nums">
                    {c.qtd ? `${c.qtd} ${c.qtd === 1 ? "concurso" : "concursos"}` : "Nenhum aberto agora"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
