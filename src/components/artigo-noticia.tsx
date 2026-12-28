import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { dataHoraNoticia, dataNoticia, type Noticia } from "@/lib/noticias";
import { SITE_NOME, SITE_URL } from "@/lib/site";
import { CartaoNoticia } from "./cartao-noticia";
import { TextoNoticia } from "./texto-noticia";
import { botaoClasses, Cartao, Etiqueta } from "./ui";

/** Corpo da página de uma notícia: cabeçalho, "Em resumo", texto, fonte oficial, botão do simulado e relacionadas. */

type Guia = { id: string; orgaoCurto: string; cargo: string };

const PRINCIPAL = "!border-fg !bg-fg font-semibold !text-bg hover:!bg-fg/90";

function Relacionadas({ n, lista, guia }: { n: Noticia; lista: Noticia[]; guia?: Guia }) {
  return (
    <aside aria-labelledby="relacionadas" className="flex flex-col gap-3">
      <h2 id="relacionadas" className="text-sm font-medium text-muted">
        Relacionadas
      </h2>
      <ul className="flex flex-col gap-3">
        {lista.map((x) => (
          <li key={x.slug}>
            <CartaoNoticia n={x} />
          </li>
        ))}
        <li>
          <Cartao className="transition-colors hover:bg-line/40">
            <Link href={`/noticias/cronograma/${n.concursoId}`} className="flex flex-col gap-3 p-6">
              <Etiqueta tom="accent">{n.orgaoCurto}</Etiqueta>
              <span className="text-lg leading-snug font-semibold">Cronograma do concurso {n.orgaoCurto}</span>
              <span className="text-sm text-muted">Edital, inscrições, prova e próximas etapas.</span>
            </Link>
          </Cartao>
        </li>
        {guia && (
          <li>
            <Cartao className="transition-colors hover:bg-line/40">
              <Link
                href={`/concursos/${guia.id}`}
                className="flex flex-col gap-3 p-6"
              >
                <Etiqueta tom="accent">{guia.orgaoCurto}</Etiqueta>
                <span className="text-lg leading-snug font-semibold">
                  Guia do concurso {guia.orgaoCurto} {guia.cargo}
                </span>
                <span className="text-sm text-muted">
                  Requisitos, etapas, matérias e simulados.
                </span>
              </Link>
            </Cartao>
          </li>
        )}
      </ul>
    </aside>
  );
}

export function ArtigoNoticia({
  n,
  relacionadas,
  guia,
}: {
  n: Noticia;
  relacionadas: Noticia[];
  guia?: Guia;
}) {
  const jsonLd = n.publicada
    ? [
        {
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: n.titulo,
          description: n.resumo,
          datePublished: n.publicadaEm,
          dateModified: n.atualizadaEm,
          mainEntityOfPage: `${SITE_URL}/noticias/${n.slug}`,
          author: { "@type": "Organization", name: SITE_NOME, url: SITE_URL },
          publisher: {
            "@type": "Organization",
            name: SITE_NOME,
            url: SITE_URL,
            logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-512.png` },
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Notícias",
              item: `${SITE_URL}/noticias`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: n.orgaoCurto,
              item: `${SITE_URL}/noticias${n.orgaoId ? `?concurso=${n.orgaoId}` : ""}`,
            },
            { "@type": "ListItem", position: 3, name: n.titulo },
          ],
        },
      ]
    : null;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,720px)_minmax(0,1fr)] lg:gap-12">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <article className="flex min-w-0 flex-col gap-6">
        <nav aria-label="Você está em" className="text-sm text-muted">
          <Link href="/noticias" className="hover:text-fg hover:underline">
            Notícias
          </Link>{" "}
          ›{" "}
          {n.orgaoId ? (
            <Link
              href={`/noticias?concurso=${n.orgaoId}`}
              className="hover:text-fg hover:underline"
            >
              {n.orgaoCurto}
            </Link>
          ) : (
            <span>{n.orgaoCurto}</span>
          )}
        </nav>
        <header className="flex flex-col gap-3">
          <span className="flex flex-wrap gap-2">
            <Etiqueta tom="accent">
              {[n.orgaoCurto, n.cargosRotulo].filter(Boolean).join(" · ")}
            </Etiqueta>
            {!n.publicada && (
              <Etiqueta tom="warn">RASCUNHO · SÓ VOCÊ VÊ</Etiqueta>
            )}
          </span>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[40px]">
            {n.titulo}
          </h1>
          <p className="text-sm text-muted tabular-nums">
            {n.publicadaEm ? (
              <>
                Publicada em{" "}
                <time dateTime={n.publicadaEm}>
                  {dataNoticia(n.publicadaEm)}
                </time>{" "}
                ·{" "}
              </>
            ) : (
              "Ainda não publicada · "
            )}
            Atualizada em{" "}
            <time dateTime={n.atualizadaEm}>
              {dataHoraNoticia(n.atualizadaEm)}
            </time>
          </p>
        </header>

        <Cartao className="flex flex-col gap-2 p-6">
          <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">
            Em resumo
          </span>
          <p className="text-base leading-relaxed">{n.resumo}</p>
        </Cartao>

        <TextoNoticia markdown={n.corpo} />

        <section aria-labelledby="fonte" className="flex flex-col gap-2 pt-2">
          <h2 id="fonte" className="text-xl font-semibold">
            Fonte oficial
          </h2>
          <a
            href={n.fonteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-start gap-1 font-medium text-grafico-texto hover:underline"
          >
            <ArrowUpRight className="mt-0.5 size-4 flex-none" aria-hidden />
            {n.fonteNome}
          </a>
        </section>

        {n.cargoId && (
          <Cartao className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold">
                  Treine para a {n.orgaoCurto}
                </span>
                <span className="text-sm text-muted">
                  Seu primeiro simulado completo é grátis.
                </span>
              </span>
              <Link
                href={`/prova/${n.cargoId}`}
                className={`${botaoClasses("primario", "lg")} ${PRINCIPAL}`}
              >
                Fazer simulado grátis
              </Link>
            </div>
          </Cartao>
        )}
      </article>
      <Relacionadas n={n} lista={relacionadas} guia={guia} />
    </div>
  );
}
