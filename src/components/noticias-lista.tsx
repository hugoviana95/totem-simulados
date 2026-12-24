"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/shadcn/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/shadcn/toggle-group";
import { botaoClasses } from "./ui";

const pilula =
  "h-9 flex-none !rounded-full !border !border-botao-borda bg-botao px-4 text-sm font-medium text-fg first:rounded-full last:rounded-full hover:bg-botao-hover hover:text-fg data-[state=on]:!border-fg data-[state=on]:bg-fg data-[state=on]:text-bg";

const VISIVEIS = 6;

/** Filtro por concurso em pílulas que são links (/noticias?concurso=pcpe), para o Google indexar cada filtro. */
export function FiltroConcurso({ opcoes, atual }: { opcoes: { id: string; nome: string; href?: string }[]; atual: string }) {
  const link = (o: { id: string; href?: string }) => o.href ?? `/noticias?concurso=${o.id}`;
  const visiveis = opcoes.slice(0, VISIVEIS);
  const resto = opcoes.slice(VISIVEIS);
  const atualNoResto = resto.find((o) => o.id === atual);
  return (
    <ToggleGroup
      type="single"
      value={atual || "todos"}
      aria-label="Filtrar por concurso"
      className="-mx-1 flex w-auto max-w-full justify-start gap-2 overflow-x-auto px-1 pb-1 shadow-none"
    >
      <ToggleGroupItem value="todos" asChild className={pilula}>
        <Link href="/noticias?concurso=todos" scroll={false}>Todos</Link>
      </ToggleGroupItem>
      {visiveis.map((o) => (
        <ToggleGroupItem key={o.id} value={o.id} asChild className={pilula}>
          <Link href={link(o)} scroll={false}>{o.nome}</Link>
        </ToggleGroupItem>
      ))}
      {resto.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            className={`${pilula} inline-flex items-center gap-1 rounded-full border data-[state=open]:bg-botao-hover ${atualNoResto ? "!border-fg !bg-fg !text-bg hover:!bg-fg/90 data-[state=open]:!bg-fg/90" : ""}`}
          >
            {atualNoResto?.nome ?? "Mais"}
            <ChevronDown className="size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {resto.map((o) => (
              <DropdownMenuItem key={o.id} asChild>
                <Link href={link(o)} scroll={false}>{o.nome}</Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </ToggleGroup>
  );
}

const POR_VEZ = 12;

/** Grade de cartões com "Carregar mais" (mostra 12 de cada vez). */
export function GradeNoticias({ cartoes }: { cartoes: ReactNode[] }) {
  const [mostrar, setMostrar] = useState(POR_VEZ);
  return (
    <div className="flex flex-col items-center gap-8">
      <ul className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">{cartoes.slice(0, mostrar)}</ul>
      {cartoes.length > mostrar && (
        <button type="button" onClick={() => setMostrar((m) => m + POR_VEZ)} className={botaoClasses("secundario")}>
          Carregar mais
        </button>
      )}
    </div>
  );
}
