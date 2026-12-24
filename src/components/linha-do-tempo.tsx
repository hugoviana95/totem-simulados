"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/shadcn/card";
import { Skeleton } from "@/components/shadcn/skeleton";
import type { Noticia } from "@/lib/noticias";
import { botaoClasses, Etiqueta } from "./ui";

/** Item já com a data pronta (calculada no servidor, no fuso de São Paulo). */
export type ItemLinha = Pick<
  Noticia,
  "slug" | "orgaoCurto" | "titulo" | "resumo" | "publicadaEm"
> & { dia: string; ano: string };

const POR_VEZ = 10;

/**
 * Lista de notícias em linha do tempo: uma abaixo da outra, da mais nova para a mais antiga,
 * com a linha vertical à esquerda, um ponto por notícia e a data junto do ponto.
 */
export function LinhaDoTempo({ itens }: { itens: ItemLinha[] }) {
  const [mostrar, setMostrar] = useState(POR_VEZ);
  const visiveis = itens.slice(0, mostrar);
  const temMais = itens.length > mostrar;
  return (
    <div className="max-w-[880px]">
      <ol className="relative flex flex-col gap-6 sm:gap-7">
        {/* Linha vertical: a 5px da margem no celular; entre a data e o card no computador. */}
        <span
          aria-hidden
          className="absolute top-2 bottom-0 left-[5px] w-0.5 bg-line sm:left-[123px]"
        />
        {visiveis.map((n) => (
          <li
            key={n.slug}
            className="relative grid gap-2 pl-7 sm:grid-cols-[100px_minmax(0,1fr)] sm:gap-12 sm:pl-0"
          >
            <span
              aria-hidden
              className="absolute top-1.5 left-0 size-3 rounded-full bg-fg ring-4 ring-bg sm:top-2.5 sm:left-[118px]"
            />
            <time
              dateTime={n.publicadaEm ?? undefined}
              className="flex items-baseline gap-1.5 text-sm tabular-nums sm:flex-col sm:items-end sm:gap-0 sm:pt-1.5 sm:text-right"
            >
              <span className="font-semibold text-fg sm:text-base">
                {n.dia}
              </span>
              <span className="text-muted">{n.ano}</span>
            </time>
            <Card className="gap-0 rounded-xl border-line bg-surface py-0 shadow-none transition-colors hover:bg-line focus-within:ring-2 focus-within:ring-fg">
              <Link
                href={`/noticias/${n.slug}`}
                className="flex flex-col gap-2.5 rounded-xl p-5 outline-none sm:p-6"
              >
                <Etiqueta tom="accent">{n.orgaoCurto}</Etiqueta>
                <h3 className="text-lg leading-snug font-semibold">
                  {n.titulo}
                </h3>
                <p className="line-clamp-2 text-sm text-muted">{n.resumo}</p>
                <span className="inline-flex items-center gap-1 text-sm font-medium">
                  Ler notícia <ArrowRight className="size-4" aria-hidden />
                </span>
              </Link>
            </Card>
          </li>
        ))}
      </ol>
      <div className="relative mt-6 grid pl-7 sm:grid-cols-[100px_minmax(0,1fr)] sm:gap-12 sm:pl-0">
        <span
          aria-hidden
          className="absolute top-1 left-0 size-3 rounded-full border-2 border-line bg-bg sm:left-[118px]"
        />
        <span className="hidden sm:block" />
        {temMais ? (
          <button
            type="button"
            onClick={() => setMostrar((m) => m + POR_VEZ)}
            className={`${botaoClasses("secundario")} w-fit`}
          >
            Carregar mais
          </button>
        ) : (
          <p className="text-sm text-muted">
            Por enquanto é só. Novas notícias entram no topo assim que saem nos
            sites oficiais.
          </p>
        )}
      </div>
    </div>
  );
}

/** Esqueleto da linha do tempo enquanto a lista carrega. */
export function LinhaDoTempoCarregando() {
  return (
    <div className="relative flex max-w-[880px] flex-col gap-6" aria-hidden>
      <span className="absolute top-2 bottom-0 left-[5px] w-0.5 bg-line sm:left-[123px]" />
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="relative grid gap-2 pl-7 sm:grid-cols-[100px_minmax(0,1fr)] sm:gap-12 sm:pl-0"
        >
          <span className="absolute top-1.5 left-0 size-3 rounded-full bg-line ring-4 ring-bg sm:top-2.5 sm:left-[118px]" />
          <Skeleton className="h-4 w-16 sm:justify-self-end" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      ))}
    </div>
  );
}
