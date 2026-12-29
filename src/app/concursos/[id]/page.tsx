import { ScrollArea } from "@/components/shadcn/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { EtiquetaStatus } from "@/components/etiqueta-status";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { BotaoLink, botaoClasses, Cartao, Container } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { type Edital, type Simulado } from "@/lib/dados";
import { SITE_NOME, SITE_URL } from "@/lib/site";
import { guiaDoCargo } from "@/lib/guias";
import { bancaComSimulado } from "@/lib/bancas";
import { pacoteDoCargo } from "@/lib/pacotes";
import { CartaoPacote } from "@/components/cartao-pacote";
import { LinkMarcandoConcurso } from "@/components/marcar-concurso";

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

const titulo = (e: Edital) => `Concurso ${e.orgaoCurto} ${e.cargo}`;

/** Título para o Google: começa por "Simulado" (o que o aluno busca) e mantém "Concurso" e a data da prova. */
const tituloSeo = (e: Edital) =>
  `Simulado ${e.orgaoCurto} ${e.cargo}${e.banca ? ` (${e.banca})` : ""} | Concurso${/^\d/.test(e.dataProva) ? `, prova ${e.dataProva}` : ""}`;

export async function generateMetadata({ params }: PageProps<"/concursos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const d = await dados(id);
  if (!d) return { title: "Concurso não encontrado", robots: { index: false } };
  const { edital: e, lista } = d;
  const g = await guiaDoCargo(e.id);
  const simulados = lista.length
    ? `${lista.length} ${lista.length === 1 ? "simulado" : "simulados"} ${e.banca ? `no estilo ${e.banca}` : "no estilo da prova"}, o 1º grátis. `
    : "";
  const numeros = [g?.vagas && `${g.vagas} vagas`, g?.salario && `salário ${g.salario.split(" (")[0]}`].filter(Boolean).join(", ");
  const descricao = `${simulados}${numeros ? `${numeros}. ` : ""}Requisitos, etapas e matérias do concurso ${e.orgao} (${e.cargo}), banca ${e.banca || "a definir"}, com gabarito comentado e comparação com o mínimo do edital.`;
  return {
    title: tituloSeo(e),
    description: descricao,
    alternates: { canonical: `/concursos/${e.id}` },
    openGraph: { title: tituloSeo(e), description: descricao, url: `${SITE_URL}/concursos/${e.id}` },
  };
}

/**
 * Produto digital: não tem frete, e a devolução segue os Termos (item 5: 7 dias, reembolso integral).
 * Sem isso o Google marca as páginas como "indexada, mas com problemas" (listagem de produto).
 */
const OFERTA_DIGITAL = {
  shippingDetails: {
    "@type": "OfferShippingDetails",
    doesNotShip: true,
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "BR" },
  },
  hasMerchantReturnPolicy: {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "BR",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 7,
    returnFees: "https://schema.org/FreeReturn",
    refundType: "https://schema.org/FullRefund",
    merchantReturnLink: `${SITE_URL}/termos`,
  },
};

export default async function ConcursoPage({ params }: PageProps<"/concursos/[id]">) {
  const { id } = await params;
  const d = await dados(id);
  if (!d) notFound();
  const { edital: e, lista } = d;
  const cortes = lista.find((s) => s.cortes?.length)?.cortes ?? [];
  const materias = lista[0]?.materias ?? [];
  const questoes = materias.reduce((t, m) => t + m.questoes, 0);
  const [g, pacote, banca] = await Promise.all([guiaDoCargo(e.id), pacoteDoCargo(e.id), e.bancaId ? bancaComSimulado(e.bancaId) : null]);
  const fatos = [
    ["Vagas", g?.vagas],
    ["Salário inicial", g?.salario],
    ["Escolaridade", g?.escolaridade],
    ["Banca", e.banca || "a definir"],
    ["Inscrições até", e.inscricoesAte],
    ["Taxa de inscrição", g?.taxa],
    ["Data da prova", e.dataProva],
    ["Formato da prova", e.formato],
  ].filter(([, v]) => v);
  const preEdital = lista.length > 0 && lista.every((s) => s.fase === "pre-edital");
  const cadastro = (proximo: string) => `/entrar?cadastro=1&proximo=${encodeURIComponent(proximo)}`;

  const descricaoSimulado = (n: number) =>
    `Simulado ${n ? `de ${n} questões ` : ""}para ${titulo(e)}${e.banca ? `, no estilo da banca ${e.banca}` : ""}, com gabarito comentado e correção na hora.`;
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
        description: descricaoSimulado(s.materias?.reduce((t, m) => t + m.questoes, 0) ?? 0),
        image: `${SITE_URL}/opengraph-image`,
        sku: s.id,
        brand: { "@type": "Brand", name: SITE_NOME },
        ...(s.avaliacao ? { aggregateRating: { "@type": "AggregateRating", ratingValue: s.avaliacao.media, reviewCount: s.avaliacao.total } } : {}),
        ...(s.preco != null
          ? { offers: { "@type": "Offer", price: s.preco.toFixed(2), priceCurrency: "BRL", availability: "https://schema.org/InStock", url: `${SITE_URL}/concursos/${e.id}`, ...OFERTA_DIGITAL } }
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
              {banca ? (
                <Link href={`/bancas/${banca.id}`} className="hover:text-fg hover:underline">
                  {e.banca}
                </Link>
              ) : (
                e.banca
              )}
              {e.banca && e.uf ? " · " : ""}
              {e.uf}
            </span>
            <h1 className="text-[32px] leading-tight font-bold tracking-tight sm:text-[40px]">
              Simulado e concurso {e.orgao}: {e.cargo}
            </h1>
            <EtiquetaStatus cargo={e} />
            {e.aviso && <p className="text-sm text-muted">{e.aviso}.</p>}
          </div>

          {/* Logo no topo (quem chega pelo Google no celular via o 1º botão só depois de 3 telas): o mesmo convite da página /prova. */}
          {lista[0] && (
            <Cartao className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex flex-col gap-1">
                <span className="text-lg font-semibold">{lista[0].titulo} grátis</span>
                <span className="text-sm text-muted tabular-nums">
                  {lista[0].materias.reduce((t, m) => t + m.questoes, 0)} questões, com nota e correção na hora.
                </span>
              </div>
              <LinkMarcandoConcurso
                concurso={e.id}
                gratis
                href={cadastro(`/comecar/${e.id}`)}
                className="inline-flex h-12 w-full flex-none items-center justify-center rounded-lg bg-fg px-6 font-semibold text-bg hover:opacity-90 sm:w-auto"
              >
                Fazer o {lista[0].titulo} grátis
              </LinkMarcandoConcurso>
            </Cartao>
          )}

          {g && (
            <p className="rounded-lg border border-line px-4 py-3 text-sm">
              <span className="text-muted">Informações do </span>
              {g.edital.url ? (
                <a href={g.edital.url} target="_blank" rel="noopener noreferrer" className="font-medium underline hover:text-fg">
                  {g.edital.nome}
                </a>
              ) : (
                <span className="font-medium">{g.edital.nome}</span>
              )}
              <span className="text-muted">, publicado em {g.edital.data}.</span>
            </p>
          )}
          {g?.edital.pdf && (
            <a href={g.edital.pdf} download className={`${botaoClasses("secundario", "sm")} w-fit`}>
              Baixar edital (PDF)
            </a>
          )}

          {/* Ordem única em todos os concursos: texto, quadro de dados em grade, requisitos e etapas. */}
          {g && <p className="max-w-[75ch] leading-relaxed">{g.resumo}</p>}

          <Cartao className="grid grid-cols-2 gap-x-6 gap-y-5 p-6 text-sm lg:grid-cols-4">
            {fatos.map(([rotulo, valor]) => (
                <div key={rotulo} className="flex flex-col gap-0.5">
                  <span className="text-muted">{rotulo}</span>
                  <span className="font-medium tabular-nums">{valor}</span>
                </div>
              ))}
          </Cartao>

          {/* Matérias à esquerda; requisitos e etapas empilhados à direita. Sem matérias, requisitos e etapas lado a lado. Só matérias, tabela estreita. */}
          {(() => {
            const temReq = Boolean(g?.requisitos?.length);
            const temEt = Boolean(g?.etapas?.length);
            const temMat = materias.length > 0;
            if (!temReq && !temEt && !temMat) return null;
            // Com coluna da direita, no computador a tabela fica da altura dela e rola por dentro (cabeçalho e total fixos).
            // Todas as matérias continuam no HTML (SEO); no celular a lista aparece inteira.
            const rola = temReq || temEt;
            const linha = "grid grid-cols-[1fr_auto] gap-4 px-5 py-2.5";
            const materiasBloco = temMat ? (
              <section className={`flex flex-col gap-4 ${rola ? "lg:relative lg:min-h-[420px]" : ""}`} aria-labelledby="materias">
                <div className={`flex flex-col gap-4 ${rola ? "lg:absolute lg:inset-0" : ""}`}>
                  <h2 id="materias" className="text-xl font-semibold">Matérias da prova objetiva</h2>
                  <Cartao className="flex min-h-0 flex-col overflow-hidden text-sm">
                    <div
                      className={`${linha} border-b border-line font-medium text-muted ${rola ? "" : "lg:grid-cols-[1fr_auto_1fr_auto] lg:gap-x-10"}`}
                      aria-hidden
                    >
                      <span>Matéria</span>
                      <span>Questões</span>
                      {!rola && <span className="hidden lg:block">Matéria</span>}
                      {!rola && <span className="hidden lg:block">Questões</span>}
                    </div>
                    <ScrollArea type="always" className="flex min-h-0 flex-col *:data-[slot=scroll-area-viewport]:max-h-full">
                      <Table className="w-full text-left text-sm">
                        <TableHeader className="sr-only">
                          <TableRow>
                            <TableHead>Matéria</TableHead>
                            <TableHead>Questões</TableHead>
                          </TableRow>
                        </TableHeader>
                        {/* Só matérias: no computador a lista ocupa duas colunas, para não esticar nem deixar vazio ao lado. */}
                        <TableBody className={rola ? "" : "lg:grid lg:grid-cols-2 lg:gap-x-10 lg:px-5"}>
                          {materias.map((m) => (
                            <TableRow
                              key={m.nome}
                              className={`border-b border-line last:border-0 ${rola ? "" : "lg:grid lg:grid-cols-[1fr_auto] lg:[&>td]:px-0 lg:[&:nth-last-child(2):nth-child(odd)]:border-0"}`}
                            >
                              <TableCell className="py-2.5 pr-4 pl-5 whitespace-normal">
                                {m.nome}
                                {m.subtopicos?.length ? <span className="block text-sm text-muted">{m.subtopicos.join(", ")}</span> : null}
                              </TableCell>
                              <TableCell className="py-2.5 pr-5 pl-4 text-right tabular-nums">{m.questoes}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                    <div className={`${linha} border-t border-line font-medium`}>
                      <span>Total</span>
                      <span className="text-right tabular-nums">{questoes}</span>
                    </div>
                  </Cartao>
                </div>
              </section>
            ) : null;
            const lista = (
              <>
              {g?.requisitos?.length ? (
                <section className="flex flex-col gap-3" aria-labelledby="requisitos">
                  <h2 id="requisitos" className="text-xl font-semibold">Requisitos</h2>
                  <Cartao className="flex-1 p-6 text-sm">
                    <ul className="flex list-disc flex-col gap-1.5 pl-5">
                      {g.requisitos.map((r) => <li key={r}>{r}</li>)}
                    </ul>
                  </Cartao>
                </section>
              ) : null}
              {g?.etapas?.length ? (
                <section className="flex flex-col gap-3" aria-labelledby="etapas">
                  <h2 id="etapas" className="text-xl font-semibold">{preEdital ? "Etapas do último concurso" : "Etapas do concurso"}</h2>
                  <Cartao className="flex-1 p-6 text-sm">
                    <ol className="flex list-decimal flex-col gap-1.5 pl-5">
                      {g.etapas.map((r) => <li key={r}>{r}</li>)}
                    </ol>
                  </Cartao>
                </section>
              ) : null}
              </>
            );
            if (temMat && (temReq || temEt))
              return (
                <div className="grid items-start gap-6 lg:grid-cols-2">
                  {materiasBloco}
                  <div className="flex flex-col gap-6">{lista}</div>
                </div>
              );
            if (temMat) return materiasBloco;
            return <div className={`grid gap-6 ${temReq && temEt ? "md:grid-cols-2" : ""}`}>{lista}</div>;
          })()}

          {cortes.length > 0 && (
            <section className="flex flex-col gap-4" aria-labelledby="cortes">
              <h2 id="cortes" className="text-xl font-semibold">Nota de corte da última prova</h2>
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

          {g && (
            <p className="text-sm text-muted">
              Fonte: {g.edital.nome}, de {g.edital.data}. Se sair um edital novo deste órgão, as informações podem mudar: confira sempre o edital oficial e as retificações.
            </p>
          )}

          <section className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-6">
            <h2 className="text-xl font-semibold">
              {lista.length ? "Treine com simulados deste concurso" : "Simulados em desenvolvimento"}
            </h2>
            <p className="text-sm text-muted">
              {lista.length
                ? `${lista.length} ${lista.length === 1 ? "simulado" : "simulados"} no estilo da ${e.banca || "banca"}, com a mesma distribuição de matérias, gabarito comentado e correção na hora.`
                : "Estamos preparando o primeiro simulado deste concurso. Crie sua conta e avisamos quando sair."}
            </p>
            <BotaoLink href={cadastro(lista.length ? `/simulados?cargo=${e.id}` : "/painel")}>
              {lista.length ? "Ver simulados deste concurso" : "Avise-me quando sair"}
            </BotaoLink>
          </section>

          {pacote && <CartaoPacote pacote={pacote} posComPreCentavos={pacote.posComPreCentavos} avulso={pacote.simulados[0]} />}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
