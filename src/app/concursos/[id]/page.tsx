import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { BotaoLink, Cartao, Container, Etiqueta } from "@/components/ui";
import {
  EDITAIS,
  PRECO_AVULSO,
  RANKING_MINIMO,
  formatarPreco,
  getEdital,
  getQuestoes,
  materiasDoEdital,
  simuladosDoEdital,
  type Edital,
} from "@/lib/dados";

export function generateStaticParams() {
  return EDITAIS.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: PageProps<"/concursos/[id]">): Promise<Metadata> {
  const e = getEdital((await params).id);
  return { title: e ? `${e.orgaoCurto} · ${e.cargo}` : "Concurso" };
}

type Bloco = { prova: string | null; materias: { nome: string; questoes: number }[] };

/** Matérias agrupadas por prova (P1, P2...) quando o simulado traz essa informação. */
function blocosDaProva(edital: Edital): Bloco[] {
  const simulado = simuladosDoEdital(edital).find((s) => s.materias.length > 0);
  if (!simulado) return [];
  const questoes = getQuestoes(simulado);
  if (!questoes.some((q) => q.prova)) return [{ prova: null, materias: materiasDoEdital(edital) }];
  const mapa = new Map<string, Map<string, number>>();
  for (const q of questoes) {
    const p = q.prova ?? "";
    if (!mapa.has(p)) mapa.set(p, new Map());
    const m = mapa.get(p)!;
    m.set(q.materia, (m.get(q.materia) ?? 0) + 1);
  }
  return [...mapa.entries()].map(([prova, m]) => ({
    prova,
    materias: [...m.entries()].map(([nome, questoes]) => ({ nome, questoes })),
  }));
}

export default async function ConcursoPage({ params }: PageProps<"/concursos/[id]">) {
  const edital = getEdital((await params).id);
  if (!edital) notFound();

  const simulados = simuladosDoEdital(edital);
  const blocos = blocosDaProva(edital);
  const total = blocos.reduce((a, b) => a + b.materias.reduce((x, m) => x + m.questoes, 0), 0);
  const gratis = simulados.find((s) => s.status === "gratis");
  const cortes = simulados.find((s) => s.cortes?.length)?.cortes ?? [];

  return (
    <>
      <SiteHeader />
      <main>
        <Container className="flex flex-col gap-8 pt-10 pb-16">
          <nav aria-label="Caminho" className="text-sm text-muted">
            <Link href="/" className="hover:text-fg">Início</Link> /{" "}
            <Link href="/concursos" className="hover:text-fg">Concursos</Link> /{" "}
            <span className="text-fg">
              {edital.orgaoCurto} · {edital.cargo}
            </span>
          </nav>

          {/* Cabeçalho do concurso */}
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs tracking-[0.08em] text-muted uppercase">{edital.carreira}</span>
                {edital.situacao === "aberto" ? <Etiqueta tom="ok">EDITAL ABERTO</Etiqueta> : <Etiqueta tom="warn">PREVISTO</Etiqueta>}
              </div>
              <h1 className="text-[32px] leading-tight font-bold tracking-tight sm:text-[40px]">{edital.orgao}</h1>
              <p className="text-xl text-muted">{edital.cargo}</p>
            </div>
            {gratis ? (
              <BotaoLink href={`/entrar?cadastro=1&edital=${edital.id}`} tamanho="lg">
                Fazer o simulado grátis
              </BotaoLink>
            ) : simulados.length === 0 ? (
              <BotaoLink href={`/entrar?cadastro=1&edital=${edital.id}`} variante="secundario" tamanho="lg">
                Avise-me quando sair
              </BotaoLink>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-line bg-surface p-5 text-sm sm:grid-cols-4">
            {[
              ["Banca", edital.banca],
              ["Estado", edital.uf],
              ["Data da prova", edital.dataProva],
              ["Formato", edital.formato],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1">
                <dt className="text-muted">{k}</dt>
                <dd className="font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-start gap-6">
            {/* O que cai */}
            <section className="flex min-w-0 flex-[2_1_520px] flex-col gap-4" aria-labelledby="o-que-cai">
              <h2 id="o-que-cai" className="text-xl font-semibold">O que cai na prova</h2>
              {blocos.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
                  As matérias aparecem aqui quando o primeiro simulado deste concurso sair.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[440px] text-sm">
                    <thead className="bg-surface text-left text-muted">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-medium">Matéria</th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">Questões</th>
                        <th scope="col" className="w-[38%] px-4 py-3 font-medium">Peso na prova</th>
                      </tr>
                    </thead>
                    {blocos.map((b) => (
                      <tbody key={b.prova ?? "unica"}>
                        {b.prova && (
                          <tr className="border-t border-line">
                            <th scope="rowgroup" colSpan={3} className="px-4 pt-4 pb-1 text-left text-xs tracking-[0.06em] text-accent-text uppercase">
                              {b.prova} · {b.materias.reduce((x, m) => x + m.questoes, 0)} questões
                            </th>
                          </tr>
                        )}
                        {b.materias.map((m) => {
                          const pct = total ? (m.questoes / total) * 100 : 0;
                          return (
                            <tr key={m.nome} className="border-t border-line">
                              <th scope="row" className="px-4 py-3 text-left font-normal">{m.nome}</th>
                              <td className="px-4 py-3 text-right tabular-nums">{m.questoes}</td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="h-1.5 flex-1 rounded-md bg-line" aria-hidden="true">
                                    <div className="h-1.5 rounded-md bg-accent" style={{ width: `${pct}%` }} />
                                  </div>
                                  <span className="w-10 text-right text-muted tabular-nums">{Math.round(pct)}%</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    ))}
                    <tfoot>
                      <tr className="border-t border-line bg-surface font-medium">
                        <th scope="row" className="px-4 py-3 text-left">Total</th>
                        <td className="px-4 py-3 text-right tabular-nums">{total}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </section>

            {/* Lateral: simulados e cortes */}
            <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
              <Cartao className="flex flex-col gap-4 p-5">
                <h2 className="text-base font-semibold">Simulados</h2>
                {simulados.length === 0 && <p className="text-sm text-muted">Ainda não há simulados. Crie sua conta para ser avisado.</p>}
                <ul className="flex flex-col gap-3">
                  {simulados.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 border-t border-line pt-3 first:border-0 first:pt-0">
                      <div className="flex flex-col">
                        <span className="font-medium">{s.titulo}</span>
                        <span className="text-xs text-muted">
                          {s.status === "gratis" ? "grátis com cadastro" : s.lancamento ? `lançamento ${s.lancamento}` : formatarPreco(PRECO_AVULSO)}
                        </span>
                      </div>
                      {s.status === "gratis" ? <Etiqueta tom="ok">GRÁTIS</Etiqueta> : <span className="text-sm font-semibold tabular-nums">{formatarPreco(PRECO_AVULSO)}</span>}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted">Ranking entre candidatos a partir de {RANKING_MINIMO} participantes por simulado.</p>
              </Cartao>

              {cortes.length > 0 && (
                <Cartao className="flex flex-col gap-3 p-5">
                  <h2 className="text-base font-semibold">Notas de corte anteriores</h2>
                  <ul className="flex flex-col gap-2 text-sm">
                    {cortes.map((c) => (
                      <li key={c.ano} className="flex justify-between gap-3">
                        <span className="text-muted">
                          {c.ano} · {c.cargo}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {c.nota.toLocaleString("pt-BR")} / {c.maximo}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs leading-relaxed text-muted">
                    Menor nota da objetiva, na ampla concorrência, entre quem seguiu para a redação.
                  </p>
                </Cartao>
              )}
            </aside>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
