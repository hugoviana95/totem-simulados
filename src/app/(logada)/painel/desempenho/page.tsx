import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/components/shadcn/card";
import { Container } from "@/components/ui";
import { cn } from "@/lib/utils";
import { dadosDeExemplo, dadosDoBanco, desempenhoDoConcurso, respondidasNoConcurso, tempoCurto, type DesempenhoConcurso } from "../dados";

export const metadata: Metadata = { title: "Desempenho" };

const PRINCIPAL =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-fg px-[22px] py-2.5 text-center text-base font-semibold text-bg transition-[opacity,transform] duration-150 active:scale-[.97] sm:whitespace-nowrap [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-88";

/** Barras verticais: nota de cada simulado (última entrega), com a linha tracejada do mínimo do edital. */
function NotaPorSimulado({ d }: { d: DesempenhoConcurso }) {
  const primeira = d.notas[0];
  const ultima = d.notas.at(-1)!;
  const subiu = d.notas.length > 1 ? ultima.pontos - primeira.pontos : null;
  return (
    <Card className="min-w-0 gap-5 rounded-xl border-line bg-surface p-5 shadow-none sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">Nota por simulado</h2>
        {subiu != null && (
          <span className={cn("text-sm font-medium tabular-nums", subiu >= 0 ? "text-ok" : "text-warn")}>
            {subiu >= 0 ? "+" : "−"}
            {Math.abs(subiu)} desde o {primeira.titulo}
          </span>
        )}
      </div>
      <div className="relative h-[190px]" role="img" aria-label={d.notas.map((n) => `${n.titulo}: ${n.pontos} de ${n.max}`).join("; ")}>
        <div className="absolute inset-x-0 top-6 bottom-7">
          {d.minimo && (
            <span
              aria-hidden
              className="absolute inset-x-0 z-10 border-t border-dashed border-muted"
              style={{ bottom: `${Math.min(100, d.minimo.fracao * 100)}%` }}
            />
          )}
        </div>
        <ol className="absolute inset-0 flex items-stretch justify-around gap-3">
          {d.notas.map((n, i) => (
            <li key={n.rotulo} className="flex w-full max-w-14 flex-col items-center">
              <span className="h-6 text-sm font-semibold tabular-nums">{n.pontos}</span>
              <span className="relative flex w-full flex-1 items-end">
                <span
                  className="desempenho-barra block w-full rounded-t-md bg-grafico"
                  style={{ height: `${Math.max(2, n.pct)}%`, animationDelay: `${i * 70}ms` }}
                />
              </span>
              <span className="flex h-7 items-end text-[13px] text-muted tabular-nums">{n.rotulo}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="flex items-center gap-2 text-sm text-muted">
        {d.minimo ? (
          <>
            <span aria-hidden className="w-5 border-t border-dashed border-muted" />
            Mínimo do edital: {d.minimo.texto}
          </>
        ) : (
          <>Pontos em cada simulado, contando a última entrega.</>
        )}
      </p>
    </Card>
  );
}

function PorMateria({ d }: { d: DesempenhoConcurso }) {
  return (
    <Card className="min-w-0 gap-5 rounded-xl border-line bg-surface p-5 shadow-none sm:p-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-semibold">Acertos por matéria</h2>
        <p className="text-sm text-muted">Todos os simulados entregues deste concurso, refazendo inclusive</p>
      </div>
      <ul className="rolagem -mr-3 flex max-h-[460px] flex-col gap-4 overflow-y-auto pr-3">
        {d.materias.map((m, i) => (
          <li key={m.nome} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0">{m.nome}</span>
              <span className="flex-none text-muted tabular-nums">
                <span className="font-medium text-fg">{m.acertos}</span> de {m.questoes} · {m.pct}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-md bg-line">
              <div className="desempenho-linha h-1.5 rounded-md bg-grafico" style={{ width: `${m.pct}%`, animationDelay: `${i * 40}ms` }} />
            </div>
            {m.subtopicos.length > 0 && (
              <ul className="mt-1 flex flex-col gap-1 border-l border-line pl-3">
                {m.subtopicos.map((s) => (
                  <li key={s.nome} className="flex justify-between gap-3 text-[13px] text-muted">
                    <span className="min-w-0 truncate">{s.nome}</span>
                    <span className="flex-none tabular-nums">
                      {s.pct}% · {s.questoes} {s.questoes === 1 ? "questão" : "questões"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

const QUADRO = "min-w-0 gap-0 rounded-2xl border-line bg-surface p-[18px] shadow-none";
const NUMERO = "mt-2 text-[34px] leading-none font-bold tracking-[-0.04em] tabular-nums";

/** Quadros do topo: questões respondidas, última nota e simulados feitos, só do concurso escolhido. */
function Resumo({ d, respondidas }: { d: DesempenhoConcurso; respondidas: { total: number; certas: number } | null }) {
  const u = d.ultima!;
  const usaPontos = u.max > 0 && u.pontos !== Math.round((u.pct / 100) * u.max);
  return (
    <div className="grid grid-cols-2 gap-3 min-[760px]:grid-cols-3">
      {respondidas && (
        <Card className={cn(QUADRO, "col-span-2 min-[760px]:col-span-1")}>
          <p className="text-[13px] text-muted">Questões respondidas</p>
          <p className={NUMERO}>{respondidas.total.toLocaleString("pt-BR")}</p>
          <p className="mt-2 text-sm text-muted tabular-nums">
            {respondidas.certas.toLocaleString("pt-BR")} certas · {(respondidas.total - respondidas.certas).toLocaleString("pt-BR")} erradas
          </p>
        </Card>
      )}
      <Card className={QUADRO}>
        <p className="flex justify-between gap-2 text-[13px] text-muted">
          <span>Última nota</span>
          {u.variacao != null && u.variacao !== 0 && (
            <span className={cn("font-semibold tabular-nums", u.variacao > 0 ? "text-ok" : "text-warn")}>
              {u.variacao > 0 ? "+" : "−"}
              {Math.abs(u.variacao)}
            </span>
          )}
        </p>
        <p className={NUMERO}>
          {usaPontos ? (
            <>
              {u.pontos}
              <span className="text-[.5em] tracking-[-0.01em] text-faint"> /{u.max}</span>
            </>
          ) : (
            `${u.pct}%`
          )}
        </p>
        <p className="mt-2 text-sm text-muted">{u.titulo}</p>
      </Card>
      <Card className={QUADRO}>
        <p className="text-[13px] text-muted">Simulados feitos</p>
        <p className={NUMERO}>{d.feitos.total}</p>
        <p className="mt-2 text-sm text-muted tabular-nums">
          {d.feitos.gratis} grátis · {d.feitos.comprados} {d.feitos.comprados === 1 ? "comprado" : "comprados"}
        </p>
      </Card>
    </div>
  );
}

/** Tempo médio por questão em cada matéria, da mais demorada para a mais rápida. */
function TempoPorMateria({ d }: { d: DesempenhoConcurso }) {
  const tempos = d.materias
    .filter((m) => m.tempoMedioSeg != null)
    .map((m) => ({ nome: m.nome, seg: m.tempoMedioSeg! }))
    .sort((a, b) => b.seg - a.seg);
  if (!tempos.length) return null;
  const maior = Math.max(1, ...tempos.map((t) => t.seg));
  return (
    <Card className="min-w-0 gap-5 rounded-xl border-line bg-surface p-5 shadow-none sm:p-6">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-semibold">Tempo médio por questão</h2>
        <p className="text-sm text-muted">Da matéria que mais te atrasa para a mais rápida</p>
      </div>
      <ul className="rolagem -mr-3 flex max-h-[460px] flex-col gap-4 overflow-y-auto pr-3">
        {tempos.map((t, i) => (
          <li key={t.nome} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0">{t.nome}</span>
              <span className="flex-none font-medium tabular-nums">{tempoCurto(t.seg)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-md bg-line">
              <div className="desempenho-linha h-1.5 rounded-md bg-grafico" style={{ width: `${(t.seg / maior) * 100}%`, animationDelay: `${i * 40}ms` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

async function Conteudo() {
  const painel = (await dadosDoBanco()) ?? dadosDeExemplo();
  const [d, respondidas] = await Promise.all([desempenhoDoConcurso(painel.cargoAlvo), respondidasNoConcurso(painel.cargoAlvo)]);
  const edital = painel.editais.find((e) => e.id === painel.cargoAlvo);
  const primeiro = edital?.simulados[0];
  const gratis = primeiro && painel.primeiroGratis.includes(primeiro);
  const cabecalho = (
    <div className="flex flex-col gap-1">
      <h1 className="text-[32px] leading-tight font-bold tracking-tight">Desempenho</h1>
      {d && (
        <p className="text-muted tabular-nums">
          {d.concurso} · {d.cargo} · {d.entregues} {d.entregues === 1 ? "simulado entregue" : "simulados entregues"}
        </p>
      )}
    </div>
  );
  if (!d || d.notas.length === 0)
    return (
      <>
        {cabecalho}
        <Card className="painel-sobe max-w-[640px] gap-2 rounded-xl border-line bg-surface p-6 shadow-none sm:p-8">
          <h2 className="text-xl font-semibold">Seu desempenho aparece aqui.</h2>
          <p className="text-muted">
            {d
              ? `Entregue o primeiro simulado da ${d.concurso} para ver sua nota em cada um, os acertos por matéria e o tempo por questão.`
              : "Escolha seu concurso no painel para ver sua nota em cada simulado, os acertos por matéria e o tempo por questão."}
          </p>
          <Link
            href={gratis && primeiro ? `/simulados/${primeiro}` : "/painel"}
            className={cn(PRINCIPAL, "mt-4 self-start max-sm:w-full")}
          >
            {gratis ? "Começar o Simulado 1 grátis" : "Ir para o painel"}
          </Link>
        </Card>
      </>
    );
  return (
    <>
      {cabecalho}
      <div className="painel-sobe flex flex-col gap-4">
        <Resumo d={d} respondidas={respondidas} />
        <div className="grid grid-cols-1 items-start gap-4 min-[960px]:grid-cols-[1fr_1.3fr]">
          <div className="flex min-w-0 flex-col gap-4">
            <NotaPorSimulado d={d} />
            <TempoPorMateria d={d} />
          </div>
          {d.materias.length > 0 && <PorMateria d={d} />}
        </div>
      </div>
    </>
  );
}

export default function DesempenhoPage() {
  return (
    <main>
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <Suspense fallback={<EsqueletoLista />}>
          <Conteudo />
        </Suspense>
      </Container>
    </main>
  );
}
