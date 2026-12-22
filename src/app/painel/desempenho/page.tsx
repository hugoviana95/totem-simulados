import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { SiteFooter } from "@/components/site-header";
import { GraficoEvolucao } from "@/components/grafico-evolucao";
import { Cartao, Container } from "@/components/ui";
import { dadosDeExemplo, dadosDoBanco, tempoCurto } from "../dados";

export const metadata: Metadata = { title: "Desempenho" };

async function Conteudo() {
  const d = (await dadosDoBanco()) ?? dadosDeExemplo();
  const tempos = d.porMateria
    .filter((m) => m.tempoMedioSeg != null)
    .map((m) => ({ nome: m.nome, seg: m.tempoMedioSeg! }))
    .sort((x, y) => y.seg - x.seg);
  const maiorTempo = Math.max(1, ...tempos.map((t) => t.seg));
  if (d.feitos.total === 0 && d.evolucao.length === 0)
    return (
      <Cartao className="flex flex-col gap-2 p-6">
        <p className="text-base">Seus números aparecem depois do primeiro simulado.</p>
        <Link href="/painel" className="text-sm font-medium text-accent-text hover:underline">Voltar ao painel</Link>
      </Cartao>
    );
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <Cartao className="flex flex-col gap-1.5 p-5">
          <span className="text-sm text-muted">Última nota</span>
          <span className="text-4xl font-bold tracking-[-0.03em] tabular-nums">{d.ultima ? `${d.ultima.nota}%` : "—"}</span>
          <span className="font-mono text-sm text-muted">
            {d.ultima ? (
              <>
                {d.ultima.variacao != null && (
                  <span className={d.ultima.variacao >= 0 ? "text-ok" : "text-warn"}>
                    {d.ultima.variacao >= 0 ? "▲" : "▼"} {Math.abs(d.ultima.variacao)} pts ·{" "}
                  </span>
                )}
                {d.ultima.rotulo}
              </>
            ) : (
              "faça seu primeiro simulado"
            )}
          </span>
        </Cartao>
        <Cartao className="flex flex-col gap-1.5 p-5">
          <span className="text-sm text-muted">Simulados feitos</span>
          <span className="text-4xl font-bold tracking-[-0.03em] tabular-nums">{d.feitos.total}</span>
          <span className="font-mono text-sm text-muted">
            {d.feitos.gratis} grátis · {d.feitos.comprados} comprados
          </span>
        </Cartao>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
        <Cartao className="flex min-w-0 flex-col gap-4 p-6 md:col-span-2 lg:col-span-1">
          <h2 className="text-base font-semibold">Evolução da nota</h2>
          {d.evolucao.length > 0 ? (
            <GraficoEvolucao pontos={d.evolucao} />
          ) : (
            <p className="text-sm text-muted">O gráfico aparece quando você entregar o primeiro simulado.</p>
          )}
        </Cartao>
        <Cartao className="flex min-w-0 flex-col gap-4 p-6">
          <h2 className="text-base font-semibold">Acertos por matéria</h2>
          {d.porMateria.length === 0 && <p className="text-sm text-muted">Sem simulados entregues ainda.</p>}
          <div className="rolagem -mr-3 flex max-h-[232px] flex-col gap-4 overflow-y-auto pr-3">
            {d.porMateria.map((m) => (
              <div key={m.nome} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>{m.nome}</span>
                  <span className="font-mono">{m.pct}%</span>
                </div>
                <div className="h-1.5 rounded-md bg-line">
                  <div className="h-1.5 rounded-md bg-grafico" style={{ width: `${m.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Cartao>
        <Cartao className="flex min-w-0 flex-col gap-4 p-6">
          <h2 className="text-base font-semibold">Tempo médio por questão</h2>
          {tempos.length === 0 && <p className="text-sm text-muted">Sem tempo registrado ainda.</p>}
          <div className="rolagem -mr-3 flex max-h-[232px] flex-col gap-4 overflow-y-auto pr-3">
            {tempos.map((m) => (
              <div key={m.nome} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>{m.nome}</span>
                  <span className="font-mono">{tempoCurto(m.seg)}</span>
                </div>
                <div className="h-1.5 rounded-md bg-line">
                  <div className="h-1.5 rounded-md bg-grafico" style={{ width: `${(m.seg / maiorTempo) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Cartao>
      </div>
    </>
  );
}

export default function DesempenhoPage() {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Desempenho" }]} />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <h1 className="text-[32px] font-bold tracking-tight">Desempenho</h1>
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
