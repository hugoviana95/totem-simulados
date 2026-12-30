"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { EtiquetaStatus } from "@/components/etiqueta-status";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { Badge } from "@/components/shadcn/badge";
import { Card } from "@/components/shadcn/card";
import { Input } from "@/components/shadcn/input";
import { Separator } from "@/components/shadcn/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/shadcn/tabs";
import { buscar, indice } from "@/lib/busca-concurso";
import { textoInscricoes, type Carreira, type Edital } from "@/lib/dados";
import { carreiraInicial, noFiltro, resumirOrgaos } from "./menu-carreiras";
import { PedidoInclusao } from "./pedido-inclusao";

function detalhe(e: Edital) {
  const insc = textoInscricoes(e);
  return [e.banca || "Banca a definir", e.uf, insc].filter(Boolean).join(" · ");
}

/** Página inicial: carreira (abas) → concursos (ou busca). Cada concurso abre a página dele (/prova/<cargo>). */
export function InicioConcursos({ editais, carreiras }: { editais: Edital[]; carreiras: Carreira[] }) {
  const resumo = useMemo(() => resumirOrgaos(editais.map((e) => ({ orgaoId: e.orgaoId, simulados: e.simulados.length, aberto: e.situacao === "aberto" }))), [editais]);
  // Só carreiras e órgãos com concurso no site.
  const comConcurso = useMemo(() => new Set(editais.map((e) => e.orgaoId).filter(Boolean)), [editais]);
  const carreirasAtivas = useMemo(
    () => carreiras.map((c) => ({ ...c, orgaos: c.orgaos.filter((o) => comConcurso.has(o.id)) })).filter((c) => c.orgaos.length > 0),
    [carreiras, comConcurso],
  );
  const [carreiraId, setCarreiraId] = useState(() => carreiraInicial(carreirasAtivas, resumo));
  const [busca, setBusca] = useState("");
  const carreira = carreirasAtivas.find((c) => c.id === carreiraId);
  const indices = useMemo(() => editais.map((e) => indice(e)), [editais]);
  const t = busca.trim();
  const lista = t ? buscar(t, indices).map((i) => editais[i]) : editais.filter((e) => noFiltro(e.orgaoId, carreira, null));
  // Indicador que desliza até a aba ativa.
  const abas = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const medir = () => {
      const a = abas.current?.querySelector<HTMLElement>('[data-state="active"]');
      if (a) setInd({ x: a.offsetLeft, w: a.offsetWidth });
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [carreiraId, carreirasAtivas.length]);

  return (
    <section id="concurso" className="scroll-mt-20 border-t border-line pt-8 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className="max-w-[16em] text-[clamp(26px,3.4vw,36px)] leading-[1.1] font-bold tracking-[-0.03em]">
          Para qual concurso você está estudando?
        </h2>
        <span className="text-sm text-muted tabular-nums">
          {editais.length} {editais.length === 1 ? "concurso" : "concursos"}
        </span>
      </div>

      {carreirasAtivas.length > 0 && (
        <Tabs
          value={carreiraId}
          onValueChange={(v) => {
            setCarreiraId(v);
            setBusca("");
          }}
          className="mt-7 max-w-full"
        >
          <TabsList
            ref={abas}
            aria-label="Carreira"
            className="relative h-auto max-w-full justify-start gap-0.5 overflow-x-auto rounded-xl border border-line bg-surface p-1 [scrollbar-width:none]"
          >
            {ind && (
              <span
                aria-hidden="true"
                className="inicio-indicador absolute top-1 left-0 h-9 rounded-lg border border-line bg-bg"
                style={{ transform: `translateX(${ind.x}px)`, width: ind.w }}
              />
            )}
            {carreirasAtivas.map((c) => (
              <TabsTrigger
                key={c.id}
                value={c.id}
                className="relative z-[1] h-9 flex-none rounded-lg border-0 px-3.5 text-sm font-medium text-muted transition-colors duration-200 data-[state=active]:bg-transparent data-[state=active]:text-fg data-[state=active]:shadow-none dark:text-muted dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-fg"
              >
                {c.nome}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <div className="relative mt-4">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
        <Input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar cargo, órgão ou estado"
          aria-label="Buscar concurso"
          className="h-12 rounded-xl border-line bg-surface pl-10 text-base shadow-none md:text-base dark:bg-surface"
        />
      </div>

      {lista.length > 0 ? (
        <Card key={t ? "busca" : carreiraId} className="mt-4 animate-[inicio-aparece_180ms_ease] gap-0 overflow-hidden rounded-2xl border-line bg-surface py-0 shadow-none motion-reduce:animate-none">
          {lista.map((e, i) => {
            const qtd = e.simulados.length;
            return (
              <div key={e.id}>
                {i > 0 && <Separator />}
                <Link
                  href={`/prova/${e.id}`}
                  className="inicio-item grid grid-cols-[minmax(0,1fr)_16px] items-center gap-x-4 gap-y-2 p-4 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-bg sm:grid-cols-[40px_minmax(0,1fr)_auto_20px] sm:px-5 sm:py-[18px] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg"
                >
                  <span aria-hidden="true" className="hidden size-10 place-items-center rounded-[10px] border border-line bg-bg text-xs font-semibold text-muted sm:grid">
                    {e.uf || "BR"}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[17px] font-semibold tracking-[-0.015em]">{e.orgaoCurto} · {e.cargo}</span>
                    <span className="mt-0.5 line-clamp-2 text-[13px] text-muted">{detalhe(e)}</span>
                  </span>
                  <span className="col-start-1 row-start-2 flex flex-wrap items-center gap-1.5 sm:col-start-3 sm:row-start-1 sm:justify-end">
                    <EtiquetaStatus cargo={e} />
                    <Badge variant="outline" className="border-line text-fg tabular-nums">
                      {qtd > 0 ? `${qtd} ${qtd === 1 ? "simulado" : "simulados"}` : "em desenvolvimento"}
                    </Badge>
                  </span>
                  <ChevronRight aria-hidden="true" className="inicio-seta col-start-2 row-span-2 row-start-1 size-4 text-muted transition-[transform,color] duration-150 sm:col-start-4 sm:row-span-1" />
                </Link>
              </div>
            );
          })}
        </Card>
      ) : (
        <Card className="mt-4 items-start gap-2 rounded-2xl border-dashed border-line px-5 py-5 shadow-none">
          <p className="text-sm font-medium">Nenhum concurso encontrado</p>
          <p className="text-sm text-muted">Peça o seu: a gente avisa quando o simulado sair.</p>
        </Card>
      )}

      <div className="flex flex-col items-center pt-6">
        <PedidoInclusao sugestao={t} />
      </div>
    </section>
  );
}
