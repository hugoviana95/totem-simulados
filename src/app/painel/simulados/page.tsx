import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { SiteFooter } from "@/components/site-header";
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
      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-6 py-4">
          <h2 className="text-base font-semibold">Simulados que você tem</h2>
          <Link href="/simulados" className="text-sm font-medium text-accent-text hover:underline">
            Buscar todos os simulados →
          </Link>
        </div>
        {d.meus.length === 0 && (
          <p className="border-t border-line px-6 py-4 text-sm text-muted">
            Você ainda não começou nenhum simulado.{" "}
            <Link href="/simulados" className="font-medium text-accent-text hover:underline">
              Escolha um simulado
            </Link>
            .
          </p>
        )}
        <ul>
          {d.meus.map((e) => (
            <li key={e.chave} className="flex items-center gap-3 border-t border-line px-4 py-3 transition-colors hover:bg-accent-soft sm:px-6">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
                <span className="truncate text-base sm:flex-1">{e.nome}</span>
                <span className="text-sm text-muted tabular-nums">{e.meta}</span>
              </div>
              {e.pdf && <BotaoPdf href={e.pdf} />}
              {e.extra && (
                <BotaoLink href={e.extra.href} tamanho="sm" icone={ICONES[e.extra.acao]} title={e.extra.acao}>
                  {e.extra.acao}
                </BotaoLink>
              )}
              <BotaoLink href={e.href} tamanho="sm" icone={ICONES[e.acao]} title={e.acao}>
                {e.acao}
              </BotaoLink>
            </li>
          ))}
        </ul>
      </section>
  );
}

export default function MeusSimuladosPage() {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Meus simulados" }]} />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <h1 className="text-[32px] font-bold tracking-tight">Meus simulados</h1>
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
