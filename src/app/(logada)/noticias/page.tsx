import type { Metadata } from "next";
import { Suspense } from "react";
import { CartaoNoticia } from "@/components/cartao-noticia";
import { FiltroConcurso, GradeNoticias } from "@/components/noticias-lista";
import { Skeleton } from "@/components/shadcn/skeleton";
import { Cartao, Container } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { noticiasPublicadas, rascunhosDoAdmin } from "@/lib/noticias";

export const metadata: Metadata = {
  title: "Notícias de concursos",
  description:
    "Novidades dos concursos que têm simulado no Totem: editais, datas de prova, vagas e salários, sempre com link para a fonte oficial.",
  alternates: { canonical: "/noticias" },
  openGraph: { title: "Notícias de concursos", url: "/noticias" },
};

/** Concursos com simulado no banco, por órgão, para as pílulas do filtro. */
async function opcoesFiltro() {
  const { editais } = await catalogo();
  const vistos = new Map<string, string>();
  for (const e of editais)
    if (e.simulados.length && e.orgaoId && !vistos.has(e.orgaoId))
      vistos.set(e.orgaoId, e.orgaoCurto);
  return [...vistos].map(([id, nome]) => ({ id, nome }));
}

async function Lista({
  searchParams,
}: {
  searchParams: PageProps<"/noticias">["searchParams"];
}) {
  const sp = await searchParams;
  const concurso = typeof sp.concurso === "string" ? sp.concurso : "";
  const [todas, opcoes] = await Promise.all([
    noticiasPublicadas(),
    opcoesFiltro(),
  ]);
  const lista = concurso ? todas.filter((n) => n.orgaoId === concurso) : todas;
  return (
    <>
      {opcoes.length > 0 && (
        <FiltroConcurso
          opcoes={opcoes}
          atual={opcoes.some((o) => o.id === concurso) ? concurso : ""}
        />
      )}
      {lista.length ? (
        <GradeNoticias
          cartoes={lista.map((n) => (
            <li key={n.slug}>
              <CartaoNoticia n={n} />
            </li>
          ))}
        />
      ) : (
        <Cartao className="p-6 text-muted">
          {concurso
            ? "Ainda não há notícias deste concurso. Veja as dos outros em Todos."
            : "As primeiras notícias estão a caminho."}
        </Cartao>
      )}
    </>
  );
}

/** Prévia: notícias não publicadas, que só o admin logado recebe do banco. */
async function Rascunhos() {
  const rascunhos = await rascunhosDoAdmin();
  if (!rascunhos.length) return null;
  return (
    <section
      aria-labelledby="rascunhos"
      className="flex flex-col gap-4 border-t border-line pt-8"
    >
      <div className="flex flex-col gap-1">
        <h2 id="rascunhos" className="text-xl font-semibold">
          Rascunhos
        </h2>
        <p className="text-sm text-muted">
          Só você vê, porque é administrador. Não aparecem para o público nem
          para o Google.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rascunhos.map((n) => (
          <li key={n.slug}>
            <CartaoNoticia n={n} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function CarregandoLista() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-9 w-20 rounded-full" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-48 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function NoticiasPage({ searchParams }: PageProps<"/noticias">) {
  return (
    <main>
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[32px] leading-tight font-bold tracking-tight">
            Notícias de concursos
          </h1>
          <p className="max-w-[70ch] text-muted">
            Novidades dos concursos que têm simulado no Totem, sempre com link
            para a fonte oficial.
          </p>
        </div>
        <Suspense fallback={<CarregandoLista />}>
          <Lista searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={null}>
          <Rascunhos />
        </Suspense>
      </Container>
    </main>
  );
}
