import { OfertaPacote } from "@/components/oferta-pacote";
import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/shadcn/badge";
import { Suspense } from "react";
import { BotaoPdf } from "@/components/botao-pdf";
import { IconeComecar, IconeComprar, IconeRefazer, IconeResultado } from "@/components/icones";
import { BotaoLink, Container } from "@/components/ui";
import { dadosDeExemplo, dadosDoBanco } from "../dados";

export const metadata: Metadata = { title: "Meus simulados" };

/** Ícone de cada ação da lista "Meus simulados" (no celular o botão mostra só o ícone). */
const ICONES: Record<string, React.ReactNode> = {
  "Ver resultado": <IconeResultado />,
  Refazer: <IconeRefazer />,
  "Começar": <IconeComecar />,
  Comprar: <IconeComprar />,
};

async function Conteudo() {
  const d = (await dadosDoBanco()) ?? dadosDeExemplo();
  return (
      <section className="flex flex-col gap-4">
        {d.meus.length === 0 && (
          <p className="text-sm text-muted">
            Você ainda não começou nenhum simulado.{" "}
            <Link href="/simulados" className="font-medium text-accent-text hover:underline">
              Escolha um simulado
            </Link>
            .
          </p>
        )}
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {d.meus.map((e) => (
            <li key={e.chave} className="flex min-h-44 flex-col justify-between gap-4 rounded-xl border border-line bg-surface p-5">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="line-clamp-2 text-base font-semibold">{e.nome}</span>
                <span className="text-sm text-muted tabular-nums">{e.meta}</span>
                {e.situacao && (
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Badge variant="outline" className={e.situacao.aprovado ? "border-ok/40 text-ok" : "border-warn/40 text-warn"}>
                      {e.situacao.aprovado ? "Aprovado" : "Reprovado"}
                    </Badge>
                    {e.situacao.criterio}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <BotaoLink href={e.href} tamanho="sm" title={e.acao}>
                  {ICONES[e.acao]}
                  {e.acao}
                </BotaoLink>
                {e.extra && (
                  <BotaoLink href={e.extra.href} tamanho="sm" title={e.extra.acao}>
                    {ICONES[e.extra.acao]}
                    {e.extra.acao}
                  </BotaoLink>
                )}
                {e.pdf && <BotaoPdf href={e.pdf} />}
              </div>
            </li>
          ))}
        </ul>
        {d.cargoAlvo && d.meus.some((e) => e.acao === "Comprar") && <OfertaPacote cargoId={d.cargoAlvo} titulo="Simulados do seu concurso: escolha como comprar" />}
      </section>
  );
}

export default function MeusSimuladosPage() {
  return (
    <>
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <h1 className="text-[32px] font-bold tracking-tight">Meus simulados</h1>
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
