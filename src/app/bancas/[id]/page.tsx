import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Cartao, Container, Etiqueta } from "@/components/ui";
import { bancaComSimulado, bancasComSimulado, comoEhAProva } from "@/lib/bancas";
import { SITE_URL } from "@/lib/site";

/**
 * Página pública de uma banca (SEO, "simulado + banca"): os concursos dela que têm simulado no ar, como é a prova
 * em cada um e o link para a página do concurso. Tudo vem do banco; banca nova entra sozinha, sem código.
 */

export async function generateStaticParams() {
  const bancas = await bancasComSimulado();
  return bancas.length ? bancas.map((b) => ({ id: b.id })) : [{ id: "cebraspe" }];
}

export async function generateMetadata({ params }: PageProps<"/bancas/[id]">): Promise<Metadata> {
  const { id } = await params;
  const b = await bancaComSimulado(id);
  if (!b) return { title: "Banca não encontrada", robots: { index: false } };
  const n = b.concursos.reduce((t, c) => t + c.simulados.length, 0);
  const nomes = b.concursos.map((c) => `${c.edital.orgaoCurto} ${c.edital.cargo}`).join(", ");
  const descricao = `${n} simulados no estilo ${b.nome} para ${b.concursos.length} concursos: ${nomes}. Mesma distribuição de matérias da prova, gabarito comentado e correção na hora.`;
  return {
    title: `Simulados ${b.nome} para concursos`,
    description: descricao,
    alternates: { canonical: `/bancas/${b.id}` },
    openGraph: { title: `Simulados ${b.nome} para concursos`, description: descricao, url: `${SITE_URL}/bancas/${b.id}` },
  };
}

export default async function BancaPage({ params }: PageProps<"/bancas/[id]">) {
  const { id } = await params;
  const b = await bancaComSimulado(id);
  if (!b) notFound();
  const temCertoErrado = b.concursos.some((c) => c.certoErrado);
  const temMultipla = b.concursos.some((c) => !c.certoErrado);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Simulados ${b.nome}`,
    itemListElement: b.concursos.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/concursos/${c.edital.id}`,
      name: `Simulado ${c.edital.orgaoCurto} ${c.edital.cargo}`,
    })),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main>
        <Container className="flex flex-col gap-8 pt-10 pb-16">
          <nav aria-label="Você está em" className="text-sm text-muted">
            <Link href="/" className="hover:text-fg hover:underline">Início</Link> /{" "}
            <Link href="/concursos" className="hover:text-fg hover:underline">Concursos</Link> / <span className="text-fg">{b.nome}</span>
          </nav>

          <div className="flex max-w-[70ch] flex-col gap-3">
            <h1 className="text-[32px] leading-tight font-bold tracking-tight sm:text-[40px]">Simulados no estilo {b.nome}</h1>
            <p className="text-muted">
              Concursos da banca {b.nome} que já têm simulado no Totem. Cada simulado segue a distribuição de matérias e o
              jeito de cobrar da prova, com gabarito comentado e correção na hora.
            </p>
            {temCertoErrado && (
              <p className="text-muted">
                Nos concursos de Certo ou Errado, cada item é uma afirmação para julgar. Cada erro desconta 1 ponto e o item em
                branco vale zero, como no edital, e o simulado conta a nota do mesmo jeito.
                {temMultipla ? " Nos outros, a prova é de múltipla escolha, sem desconto por erro." : ""}
              </p>
            )}
            <p className="text-sm text-muted">O Totem Simulados é independente e não tem vínculo com a {b.nome}.</p>
          </div>

          <Cartao>
            <ul>
              {b.concursos.map((c, i) => (
                <li key={c.edital.id} className={i ? "border-t border-line" : ""}>
                  <Link href={`/concursos/${c.edital.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-line">
                    <span className="flex flex-col gap-0.5">
                      <span className="font-medium">
                        {c.edital.orgaoCurto} · {c.edital.cargo}
                      </span>
                      <span className="text-sm text-muted tabular-nums">
                        {[comoEhAProva(c), c.edital.uf, /^\d/.test(c.edital.dataProva) ? `prova ${c.edital.dataProva}` : (c.edital.etiqueta ?? "pré-edital")]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      {c.certoErrado && <Etiqueta>CERTO OU ERRADO</Etiqueta>}
                      <span className="text-sm text-muted tabular-nums">
                        {c.simulados.length} {c.simulados.length === 1 ? "simulado" : "simulados"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Cartao>
        </Container>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
