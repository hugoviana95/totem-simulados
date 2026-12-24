import type { Metadata } from "next";
import { Suspense } from "react";
import { CartaoNoticia } from "@/components/cartao-noticia";
import {
  LinhaDoTempo,
  LinhaDoTempoCarregando,
  type ItemLinha,
} from "@/components/linha-do-tempo";
import { FiltroConcurso } from "@/components/noticias-lista";
import Link from "next/link";
import { Skeleton } from "@/components/shadcn/skeleton";
import { botaoClasses, Cartao, Container } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { getUsuario } from "@/lib/auth";
import { concursosDoAluno } from "@/lib/concurso-aluno";
import {
  noticiasPublicadas,
  partesDataNoticia,
  rascunhosDoAdmin,
  type Noticia,
} from "@/lib/noticias";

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

/** Cargo com simulado do órgão (para o botão do Simulado 1). */
async function simuladoDoOrgao(orgaoId: string) {
  const { editais } = await catalogo();
  return editais.find((e) => e.orgaoId === orgaoId && e.simulados.length)?.id;
}

/** Órgão do certame escolhido no painel (mesma escolha do seletor), ou "" sem login ou sem escolha. */
async function orgaoDoAluno() {
  const usuario = await getUsuario();
  if (!usuario) return "";
  const [{ atual }, { editais }] = await Promise.all([
    concursosDoAluno(usuario.id),
    catalogo(),
  ]);
  return (atual && editais.find((e) => e.id === atual.id)?.orgaoId) || "";
}

const itens = (lista: Noticia[]): ItemLinha[] =>
  lista.map((n) => ({
    slug: n.slug,
    orgaoCurto: n.orgaoCurto,
    titulo: n.titulo,
    resumo: n.resumo,
    publicadaEm: n.publicadaEm,
    ...partesDataNoticia(n.publicadaEm ?? n.atualizadaEm),
  }));

/** Concurso filtrado sem notícia: aviso com os dois caminhos (todas as notícias ou o simulado). */
function SemNoticias({ nome, simulado }: { nome: string; simulado?: string }) {
  return (
    <div className="flex max-w-[880px] flex-col gap-3 rounded-xl border border-dashed border-line p-6 sm:p-8">
      <h2 className="text-lg font-semibold">
        Ainda não há notícias sobre {nome}
      </h2>
      <p className="max-w-[60ch] text-muted">
        Publicamos só o que sai nos sites oficiais do órgão e da banca. Enquanto
        isso, você pode treinar com o simulado grátis.
      </p>
      <div className="flex flex-wrap gap-3 pt-1">
        <Link
          href="/noticias?concurso=todos"
          className={botaoClasses("secundario")}
        >
          Ver todas as notícias
        </Link>
        {simulado && (
          <Link
            href={`/prova/${simulado}`}
            className={botaoClasses("secundario")}
          >
            Fazer simulado de {nome}
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * Filtro: o da URL vale mais (?concurso=pcpe, ou ?concurso=todos para ver tudo);
 * sem ele, quem está logado abre no órgão do certame escolhido no painel; os outros veem Todos.
 */
async function Lista({
  searchParams,
}: {
  searchParams: PageProps<"/noticias">["searchParams"];
}) {
  const sp = await searchParams;
  const daUrl = typeof sp.concurso === "string" ? sp.concurso : "";
  const [todas, opcoes, doAluno] = await Promise.all([
    noticiasPublicadas(),
    opcoesFiltro(),
    daUrl ? "" : orgaoDoAluno(),
  ]);
  const escolhido = daUrl === "todos" ? "" : daUrl || doAluno;
  const concurso = opcoes.some((o) => o.id === escolhido) ? escolhido : "";
  const nome = opcoes.find((o) => o.id === concurso)?.nome;
  const lista = concurso ? todas.filter((n) => n.orgaoId === concurso) : todas;
  const outras = concurso ? todas.filter((n) => n.orgaoId !== concurso) : [];
  const simulado =
    concurso && !lista.length ? await simuladoDoOrgao(concurso) : undefined;
  return (
    <>
      {opcoes.length > 0 && <FiltroConcurso opcoes={opcoes} atual={concurso} />}
      {lista.length ? (
        <LinhaDoTempo itens={itens(lista)} />
      ) : !todas.length ? (
        <Cartao className="p-6 text-muted">
          As primeiras notícias estão a caminho.
        </Cartao>
      ) : (
        <>
          <SemNoticias nome={nome ?? ""} simulado={simulado} />
          <h2 className="pt-4 text-xl font-semibold">
            Notícias dos outros concursos
          </h2>
          <LinhaDoTempo itens={itens(outras)} />
        </>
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
      <LinhaDoTempoCarregando />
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
