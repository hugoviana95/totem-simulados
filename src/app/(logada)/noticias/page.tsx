import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CartaoNoticia } from "@/components/cartao-noticia";
import { LegendaCronograma, LinhaCronograma } from "@/components/cronograma";
import { FiltroConcurso } from "@/components/noticias-lista";
import { Skeleton } from "@/components/shadcn/skeleton";
import { Cartao, Container } from "@/components/ui";
import { getUsuario } from "@/lib/auth";
import { concursosDoAluno } from "@/lib/concurso-aluno";
import { concursosDoCronograma, diasEntre, eventosVisiveis, hojeSP, type ConcursoCronograma } from "@/lib/cronograma";
import { noticiasPublicadas, rascunhosDoAdmin } from "@/lib/noticias";

export const metadata: Metadata = {
  title: "Cronograma e notícias de concursos",
  description:
    "Cronograma dos concursos que têm simulado no Totem: edital, inscrições, prova e próximas etapas, com a fonte de cada data, e as últimas notícias.",
  alternates: { canonical: "/noticias" },
  openGraph: { title: "Cronograma e notícias de concursos", url: "/noticias" },
};

/** Concurso (do cronograma) do certame escolhido no painel, ou "" sem login ou sem escolha. */
async function concursoDoAluno(lista: ConcursoCronograma[]) {
  const usuario = await getUsuario();
  if (!usuario) return "";
  const { atual } = await concursosDoAluno(usuario.id);
  return (atual && lista.find((c) => c.cargos.some((e) => e.id === atual.id))?.id) || "";
}

/**
 * ?concurso=todos mostra todos; ?concurso=<concurso ou órgão> (links antigos) abre o cronograma dele;
 * sem nada, quem está logado vai direto para o cronograma do certame escolhido.
 */
async function Lista({ searchParams }: { searchParams: PageProps<"/noticias">["searchParams"] }) {
  const sp = await searchParams;
  const daUrl = typeof sp.concurso === "string" ? sp.concurso : "";
  const lista = await concursosDoCronograma();
  const destino =
    daUrl === "todos"
      ? ""
      : daUrl
        ? lista.find((c) => c.id === daUrl || c.orgaoId === daUrl)?.id
        : await concursoDoAluno(lista);
  if (destino) redirect(`/noticias/cronograma/${destino}`);

  const hoje = await hojeSP();
  const [eventos, noticias] = await Promise.all([eventosVisiveis(), noticiasPublicadas()]);
  const janela = eventos.filter((e) => {
    const d = diasEntre(hoje, e.dataFim ?? e.data);
    return d >= -60 && d <= 90;
  });
  return (
    <>
      {lista.length > 0 && (
        <FiltroConcurso opcoes={lista.map((c) => ({ id: c.id, nome: c.orgaoCurto, href: `/noticias/cronograma/${c.id}` }))} atual="" />
      )}
      {janela.length ? (
        <>
          <LegendaCronograma />
          <LinhaCronograma eventos={janela} hoje={hoje} mostrarOrgao />
        </>
      ) : (
        <Cartao className="max-w-[880px] p-6 text-muted">As primeiras datas estão a caminho. Escolha um concurso acima para ver o que já saiu.</Cartao>
      )}
      {noticias.length > 0 && (
        <section aria-labelledby="ultimas" className="flex flex-col gap-4 pt-4">
          <h2 id="ultimas" className="text-xl font-semibold">
            Últimas notícias
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {noticias.map((n) => (
              <li key={n.slug}>
                <CartaoNoticia n={n} />
              </li>
            ))}
          </ul>
        </section>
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
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-12 w-full max-w-[880px]" />
      ))}
    </div>
  );
}

export default function NoticiasPage({ searchParams }: PageProps<"/noticias">) {
  return (
    <main>
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[32px] leading-tight font-bold tracking-tight">
            Cronograma dos concursos
          </h1>
          <p className="max-w-[70ch] text-muted">
            O que aconteceu e o que vem por aí. Cada ponto mostra de onde veio: fonte oficial ou imprensa.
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
