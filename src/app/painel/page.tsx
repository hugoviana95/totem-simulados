import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { GraficoEvolucao } from "@/components/grafico-evolucao";
import { CartaoRanking, ComparacaoCortes } from "@/components/desempenho";
import { BotaoLink, Cartao, Container } from "@/components/ui";
import { ALUNO_EXEMPLO as aluno, SIMULADOS, getSimulado } from "@/lib/dados";

export const metadata: Metadata = { title: "Área do aluno" };

function corMateria(pct: number) {
  if (pct >= 65) return { barra: "bg-ok-fill", texto: "text-ok" };
  if (pct < 60) return { barra: "bg-warn-fill", texto: "text-warn" };
  return { barra: "bg-accent", texto: "text-fg" };
}

export default function PainelPage() {
  const alvo = getSimulado(aluno.concursoAlvo)!;
  const meus = [
    { nome: `${alvo.titulo} · ${alvo.concursoCurto}`, meta: `${aluno.ultimaNota}% de acertos`, acao: "Ver resultado", href: `/simulados/${alvo.id}/resultado`, primario: false },
    { nome: "Simulado 2 · GM Campinas", meta: "disponível · 1 crédito", acao: "Começar", href: `/simulados/${SIMULADOS[2].id}`, primario: true },
    { nome: "Simulado 1 · PM SP", meta: "em breve", acao: "Avise-me", href: "#", primario: false },
  ];

  return (
    <>
      <AppHeader />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-mono text-xs tracking-[0.08em] text-muted uppercase">
                {alvo.concursoCurto} · {alvo.banca}
              </span>
              <h1 className="text-[32px] font-bold tracking-tight">Olá, {aluno.nome}</h1>
            </div>
            <span className="font-mono text-[13px] text-muted">Prova em {alvo.dataProva} · dados de exemplo</span>
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            <Cartao className="flex flex-col gap-1.5 p-5">
              <span className="text-[13px] text-muted">Última nota</span>
              <span className="text-4xl font-bold tracking-[-0.03em]">{aluno.ultimaNota}%</span>
              <span className="font-mono text-[13px] text-ok">▲ {aluno.variacao} pts</span>
            </Cartao>
            <CartaoRanking simulado={alvo} posicao={aluno.posicao} />
            <Cartao className="flex flex-col gap-1.5 p-5">
              <span className="text-[13px] text-muted">Simulados feitos</span>
              <span className="text-4xl font-bold tracking-[-0.03em]">{aluno.feitos.total}</span>
              <span className="font-mono text-[13px] text-muted">
                {aluno.feitos.gratis} grátis · {aluno.feitos.comprados} comprados
              </span>
            </Cartao>
          </div>

          <ComparacaoCortes
            simulado={alvo}
            acertos={aluno.ultimosAcertos}
            erros={aluno.ultimosErros}
            titulo="Seu último simulado comparado com as provas anteriores"
          />

          <div className="flex flex-wrap gap-4">
            <Cartao className="flex min-w-0 flex-[2_1_460px] flex-col gap-4 p-6">
              <h2 className="text-base font-semibold">Evolução da nota</h2>
              <GraficoEvolucao pontos={aluno.evolucao} />
            </Cartao>
            <Cartao className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold">Por matéria</h2>
                <span className="font-mono text-[11px] text-muted">
                  <span className="text-ok">● forte</span> · <span className="text-warn">● reforçar</span>
                </span>
              </div>
              {aluno.porMateria.map((m) => {
                const c = corMateria(m.pct);
                return (
                  <div key={m.nome} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-sm">
                      <span>{m.nome}</span>
                      <span className={`font-mono ${c.texto}`}>{m.pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-md bg-line">
                      <div className={`h-1.5 rounded-md ${c.barra}`} style={{ width: `${m.pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </Cartao>
          </div>

          <section className="overflow-hidden rounded-xl border border-line">
            <h2 className="bg-surface px-6 py-4 text-base font-semibold">Meus simulados</h2>
            <ul>
              {meus.map((e) => (
                <li key={e.nome} className="flex flex-wrap items-center gap-4 border-t border-line px-6 py-4">
                  <span className="flex-[1_1_260px] text-[15px]">{e.nome}</span>
                  <span className="font-mono text-[13px] text-muted">{e.meta}</span>
                  <BotaoLink href={e.href} variante={e.primario ? "primario" : "secundario"}>{e.acao}</BotaoLink>
                </li>
              ))}
            </ul>
          </section>
        </Container>
      </main>
    </>
  );
}
