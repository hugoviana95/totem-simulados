"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { Badge } from "@/components/shadcn/badge";
import { Card } from "@/components/shadcn/card";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Separator } from "@/components/shadcn/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/shadcn/toggle-group";
import { buscar, indice } from "@/lib/busca-concurso";
import type { Carreira, Edital } from "@/lib/dados";
import { carreiraInicial, noFiltro, resumirOrgaos } from "./menu-carreiras";
import { PedidoInclusao } from "./pedido-inclusao";

const pilula =
  "h-9 flex-none !rounded-full !border !border-line bg-surface px-4 text-sm font-medium text-fg first:rounded-full last:rounded-full hover:bg-line hover:text-fg data-[state=on]:!border-fg data-[state=on]:bg-fg data-[state=on]:text-bg";

function Bandeira({ uf }: { uf: string }) {
  return (
    <Image src={`/bandeiras/${uf ? uf.toLowerCase() : "br"}.svg`} alt="" width={20} height={14} unoptimized className="h-[14px] w-5 rounded-[2px] border border-line object-cover" />
  );
}

function detalhe(e: Edital) {
  const insc = e.inscricoesAte ? `inscrições até ${e.inscricoesAte.slice(0, 5)}` : e.situacao === "encerrado" ? "inscrições encerradas" : null;
  return [e.banca || "Banca a definir", e.uf, insc].filter(Boolean).join(" · ");
}

/** Página inicial: carreira → órgão → concursos (ou busca). Cada concurso abre a página dele (/prova/<cargo>). */
export function InicioConcursos({ editais, carreiras }: { editais: Edital[]; carreiras: Carreira[] }) {
  const resumo = useMemo(() => resumirOrgaos(editais.map((e) => ({ orgaoId: e.orgaoId, simulados: e.simulados.length, aberto: e.situacao === "aberto" }))), [editais]);
  // Só carreiras e órgãos com concurso no site.
  const comConcurso = useMemo(() => new Set(editais.map((e) => e.orgaoId).filter(Boolean)), [editais]);
  const carreirasAtivas = useMemo(
    () => carreiras.map((c) => ({ ...c, orgaos: c.orgaos.filter((o) => comConcurso.has(o.id)) })).filter((c) => c.orgaos.length > 0),
    [carreiras, comConcurso],
  );
  const [carreiraId, setCarreiraId] = useState(() => carreiraInicial(carreirasAtivas, resumo));
  const [orgao, setOrgao] = useState<string>("");
  const [busca, setBusca] = useState("");
  const carreira = carreirasAtivas.find((c) => c.id === carreiraId);
  const indices = useMemo(() => editais.map((e) => indice(e)), [editais]);
  const t = busca.trim();
  const lista = t ? buscar(t, indices).map((i) => editais[i]) : editais.filter((e) => noFiltro(e.orgaoId, carreira, orgao || null));
  const curto = (id: string) => editais.find((e) => e.orgaoId === id)?.orgaoCurto;

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 sm:gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-balance text-[28px] leading-[1.1] font-bold tracking-[-0.03em] sm:text-[40px]">
          Treine no formato da sua prova.
          <br />
          Saiba onde você está.
        </h1>
        <p className="max-w-[60ch] text-base leading-normal text-muted sm:text-lg">
          Simulados no estilo da banca do seu edital, com correção na hora, comparação com a nota de corte da última
          prova e a evolução da sua nota a cada simulado.
        </p>
      </div>
      <h2 className="-mb-4 text-lg font-semibold tracking-tight sm:text-[22px]">Para qual concurso você está estudando?</h2>
      {carreirasAtivas.length > 0 && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label className="text-sm font-normal text-muted">Carreira</Label>
            <ToggleGroup
              type="single"
              value={carreiraId}
              onValueChange={(v) => {
                if (!v) return;
                setCarreiraId(v);
                setOrgao("");
              }}
              className="-mx-1 flex w-auto justify-start gap-2 overflow-x-auto px-1 pb-1 shadow-none"
              aria-label="Carreira"
            >
              {carreirasAtivas.map((c) => (
                <ToggleGroupItem key={c.id} value={c.id} className={pilula}>
                  {c.nome}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          {carreira && (
            <div className="flex flex-col gap-2">
              <Label className="text-sm font-normal text-muted">Órgão</Label>
              <ToggleGroup type="single" value={orgao} onValueChange={setOrgao} className="-mx-1 flex w-auto justify-start gap-2 overflow-x-auto px-1 pb-1 shadow-none" aria-label="Órgão">
                {carreira.orgaos.map((o) => (
                  <ToggleGroupItem key={o.id} value={o.id} className={`${pilula} gap-2`}>
                    <Bandeira uf={o.uf} />
                    {curto(o.id) ?? o.sigla}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por cargo, órgão ou estado"
            aria-label="Buscar concurso"
            className="h-12 rounded-xl border-line bg-surface pl-10 text-base shadow-none md:text-base dark:bg-surface"
          />
        </div>

        {lista.length > 0 ? (
          <Card className="gap-0 overflow-hidden rounded-xl border-line py-0 shadow-none">
            {lista.map((e, i) => {
              const qtd = e.simulados.length;
              return (
                <div key={e.id}>
                  {i > 0 && <Separator />}
                  <Link
                    href={`/prova/${e.id}`}
                    className="group relative flex items-center gap-3.5 px-4 py-3.5 outline-none hover:bg-line focus-visible:bg-line focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-5"
                  >
                    <span className="flex size-11 flex-none items-center justify-center rounded-lg border border-line bg-bg text-center text-[11px] leading-tight font-bold">{e.orgaoCurto}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold">{e.cargo}</span>
                      <span className="line-clamp-2 text-sm text-muted">{detalhe(e)}</span>
                    </span>
                    {e.situacao === "previsto" ? (
                      <Badge className="flex-none border-transparent bg-tag-soft text-tag-text">pré-edital</Badge>
                    ) : (
                      <Badge variant="outline" className="hidden flex-none border-line text-fg tabular-nums sm:inline-flex">
                        {qtd > 0 ? `${qtd} ${qtd === 1 ? "simulado" : "simulados"}` : "em breve"}
                      </Badge>
                    )}
                    <ChevronRight aria-hidden="true" className="size-4 flex-none text-muted" />
                  </Link>
                </div>
              );
            })}
          </Card>
        ) : (
          <Card className="items-start gap-2 rounded-xl border-dashed border-line px-5 py-5 shadow-none">
            <p className="text-sm font-medium">Nenhum concurso encontrado</p>
            <p className="text-sm text-muted">Peça o seu: a gente avisa quando o simulado sair.</p>
          </Card>
        )}

        <div className="flex flex-col items-center pt-2">
          <PedidoInclusao sugestao={t} />
        </div>
      </div>
    </div>
  );
}
