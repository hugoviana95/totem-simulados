import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArtigoNoticia } from "@/components/artigo-noticia";
import { Skeleton } from "@/components/shadcn/skeleton";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { noticiasPublicadas, rascunhoPorSlug, type Noticia } from "@/lib/noticias";
import { SITE_URL } from "@/lib/site";

/** Página pública de uma notícia. Rascunho só abre para o admin logado (prévia), sem indexar. */

async function publicada(slug: string) {
  return (await noticiasPublicadas()).find((n) => n.slug === slug) ?? null;
}

export async function generateStaticParams() {
  const todas = await noticiasPublicadas();
  return todas.length ? todas.map((n) => ({ slug: n.slug })) : [{ slug: "exemplo" }];
}

export async function generateMetadata({ params }: PageProps<"/noticias/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const n = await publicada(slug);
  if (!n) return { title: "Notícia", robots: { index: false, follow: false } };
  return {
    title: n.titulo,
    description: n.resumo,
    alternates: { canonical: `/noticias/${n.slug}` },
    openGraph: {
      type: "article",
      title: n.titulo,
      description: n.resumo,
      url: `${SITE_URL}/noticias/${n.slug}`,
      publishedTime: n.publicadaEm ?? undefined,
      modifiedTime: n.atualizadaEm,
    },
  };
}


async function Artigo({ n }: { n: Noticia }) {
  const [todas, { editais }] = await Promise.all([noticiasPublicadas(), catalogo()]);
  const relacionadas = todas.filter((x) => x.concursoId === n.concursoId && x.slug !== n.slug).slice(0, 3);
  const e = n.cargoId ? editais.find((x) => x.id === n.cargoId) : undefined;
  return <ArtigoNoticia n={n} relacionadas={relacionadas} guia={e ? { id: e.id, orgaoCurto: e.orgaoCurto, cargo: e.cargo } : undefined} />;
}

async function Previa({ slug }: { slug: string }) {
  const n = await rascunhoPorSlug(slug);
  if (!n) notFound();
  return <Artigo n={n} />;
}

function CarregandoArtigo() {
  return (
    <div className="flex max-w-[720px] flex-col gap-4">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default async function NoticiaPage({ params }: PageProps<"/noticias/[slug]">) {
  const { slug } = await params;
  const n = await publicada(slug);
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main>
        <Container className="pt-10 pb-16">
          {n ? (
            <Artigo n={n} />
          ) : (
            <Suspense fallback={<CarregandoArtigo />}>
              <Previa slug={slug} />
            </Suspense>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
