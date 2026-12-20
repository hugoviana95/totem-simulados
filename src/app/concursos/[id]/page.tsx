import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { BotaoLink, Cartao, Container, Etiqueta, EtiquetaFase, NotaEstrelas } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { formatarPreco, type Edital, type Simulado } from "@/lib/dados";
import { SITE_NOME, SITE_URL } from "@/lib/site";

/** Página pública de um concurso/cargo: feita para o Google e para quem chega de anúncio ou link. */

async function dados(id: string) {
  const { editais, simulados } = await catalogo();
  const edital = editais.find((e) => e.id === id);
  if (!edital) return null;
  const lista = edital.simulados.map((s) => simulados.find((x) => x.id === s)).filter((s): s is Simulado => !!s);
  return { edital, lista };
}

/** Gera uma página estática por concurso do catálogo (rápida e boa para o Google). */
export async function generateStaticParams() {
  const { editais } = await catalogo();
  return editais.length ? editais.map((e) => ({ id: e.id })) : [{ id: "exemplo" }];
}

const titulo = (e: Edital) => `Simulado ${e.orgaoCurto} ${e.cargo}`;

export async function generateMetadata({ params }: PageProps<"/concursos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const d = await dados(id);
  if (!d) return { title: "Concurso não encontrado", robots: { index: false } };
  const { edital: e, lista } = d;
  const descricao = `Simulados para ${e.orgao} (${e.cargo}), banca ${e.banca || "a definir"}: questões no estilo da prova, gabarito comentado e comparação com a nota de corte.${lista.length ? ` ${lista.length} ${lista.length === 1 ? "simulado disponível" : "simulados disponíveis"}.` : ""}`;
  return {
    title: `${titulo(e)}${e.banca ? ` (${e.banca})` : ""}`,
    description: descricao,
    alternates: { canonical: `/concursos/${e.id}` },
    openGraph: { title: titulo(e), description: descricao, url: `${SITE_URL}/concursos/${e.id}` },
  };
}

export default async function ConcursoPage({ params }: PageProps<"/concursos/[id]">) {
  const { id } = await params;
  const d = await dados(id);
  if (!d) notFound();
  const { edital: e, lista } = d;
  const cortes = lista.find((s) => s.cortes?.length)?.cortes ?? [];
  const materias = lista[0]?.materias ?? [];
  const questoes = materias.reduce((t, m) => t + m.questoes, 0);
  const cadastro = (proximo: string) => `/entrar?cadastro=1&proximo=${encodeURIComponent(proximo)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: titulo(e),
    itemListElement: lista.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: `${titulo(e)} · ${s.titulo}`,
        brand: { "@type": "Brand", name: SITE_NOME },
        ...(s.avaliacao ? { aggregateRating: { "@type": "AggregateRating", ratingValue: s.avaliacao.media, reviewCount: s.avaliacao.total } } : {}),
        ...(s.preco != null
          ? { offers: { "@type": "Offer", price: s.preco.toFixed(2), priceCurrency: "BRL", availability: "https://schema.org/InStock", url: `${SITE_URL}/concursos/${e.id}` } }
          : {}),
      },
    })),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />
      <main>
        <Container className="flex flex-col gap-8 pt-10 pb-16">
          <nav aria-label="Você está em" className="text-sm text-muted">
            <Link href="/" className="hover:text-fg hover:underline">Início</Link> /{" "}
            <Link href="/concursos" className="hover:text-fg hover:underline">Concursos</Link> / <span className="text-fg">{e.orgaoCurto}</span>
          </nav>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">
              {[e.banca, e.uf].filter(Boolean).join(" · ")}
            </span>
            <h1 className="text-[32px] leading-tight font-bold tracking-tight sm:text-[40px]">
              Simulado {e.orgao}: {e.cargo}
            </h1>
            <p className="max-w-[720px] text-muted">
              Simulados no estilo da {e.banca || "banca"}, com a mesma distribuição de matérias da prova, gabarito comentado,
              correção na hora e comparação com a nota de corte das últimas provas.
            </p>
          </div>

          <Cartao className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-5 p-6 text-sm">
            <div className="flex flex-col gap-0.5">
              <span className="text-muted">Data da prova</span>
              <span className="font-medium tabular-nums">{e.dataProva}</span>
            </div>
            {e.inscricoesAte && (
              <div className="flex flex-col gap-0.5">
                <span className="text-muted">Inscrições até</span>
                <span className="font-medium tabular-nums">{e.inscricoesAte}</span>
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              <span className="text-muted">Banca</span>
              <span className="font-medium">{e.banca || "a definir"}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-muted">Formato</span>
              <span className="font-medium">{e.formato}</span>
            </div>
          </Cartao>

          <section className="flex flex-col gap-4" aria-labelledby="lista">
            <h2 id="lista" className="text-xl font-semibold">
              {lista.length ? `Simulados disponíveis (${lista.length})` : "Simulados"}
            </h2>
            {lista.length > 0 ? (
              <Cartao>
                <ul>
                  {lista.map((s, i) => (
                    <li key={s.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${i ? "border-t border-line" : ""}`}>
                      <span className="flex flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{s.titulo}</span>
                          <EtiquetaFase fase={s.fase} />
                          <NotaEstrelas avaliacao={s.avaliacao} />
                        </span>
                        <span className="text-[13px] text-muted tabular-nums">
                          {s.materias.reduce((t, m) => t + m.questoes, 0)} questões · {Math.round(s.duracaoMin / 60)}h de prova
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        {s.preco != null && <span className="text-sm font-semibold tabular-nums">{formatarPreco(s.preco)}</span>}
                        <BotaoLink href={cadastro(`/comprar?simulado=${s.id}`)} variante="secundario" tamanho="sm">
                          Comprar
                        </BotaoLink>
                      </span>
                    </li>
                  ))}
                </ul>
              </Cartao>
            ) : (
              <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line p-5">
                <Etiqueta tom="warn">SIMULADO EM BREVE</Etiqueta>
                <p className="text-sm text-muted">Estamos preparando o primeiro simulado deste concurso. Crie sua conta e avisamos quando sair.</p>
                <BotaoLink href={cadastro("/painel")} variante="secundario">Avise-me quando sair</BotaoLink>
              </div>
            )}
          </section>

          {materias.length > 0 && (
            <section className="flex flex-col gap-4" aria-labelledby="materias">
              <h2 id="materias" className="text-xl font-semibold">Matérias cobradas no simulado</h2>
              <Cartao className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Matéria</th>
                      <th className="px-5 py-2.5 text-right font-medium">Questões</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materias.map((m) => (
                      <tr key={m.nome} className="border-b border-line last:border-0">
                        <td className="px-5 py-2.5">{m.nome}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{m.questoes}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="px-5 py-2.5 font-medium">Total</td>
                      <td className="px-5 py-2.5 text-right font-medium tabular-nums">{questoes}</td>
                    </tr>
                  </tbody>
                </table>
              </Cartao>
            </section>
          )}

          {cortes.length > 0 && (
            <section className="flex flex-col gap-4" aria-labelledby="cortes">
              <h2 id="cortes" className="text-xl font-semibold">Nota de corte nas últimas provas</h2>
              <Cartao className="flex flex-col gap-3 p-6 text-sm">
                {cortes.map((c) => (
                  <p key={c.ano}>
                    <strong className="tabular-nums">{c.ano}:</strong>{" "}
                    <span className="tabular-nums">{c.nota.toLocaleString("pt-BR")} de {c.maximo}</span> pontos na objetiva ({c.cargo}).{" "}
                    <span className="text-muted">{c.criterio}</span>{" "}
                    <a href={c.fonte.url} target="_blank" rel="noopener noreferrer" className="text-muted underline hover:text-fg">
                      Fonte
                    </a>
                  </p>
                ))}
                <p className="text-muted">No simulado, você vê na hora se a sua nota passaria desses cortes.</p>
              </Cartao>
            </section>
          )}

          <section className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-6">
            <h2 className="text-lg font-semibold">Quer testar antes de comprar?</h2>
            <p className="text-sm text-muted">Crie sua conta grátis e faça o simulado de exemplo, com correção e gabarito comentado.</p>
            <BotaoLink href={cadastro("/painel")}>Criar conta grátis</BotaoLink>
          </section>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
