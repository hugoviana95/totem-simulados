import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CartaoNoticia } from "@/components/cartao-noticia";
import Link from "next/link";
import { nomeConcurso } from "@/components/cronograma-concurso";
import { Badge } from "@/components/shadcn/badge";
import { RegistrarConcurso } from "@/components/seguir-concurso";
import { Skeleton } from "@/components/shadcn/skeleton";
import { Cartao, Container } from "@/components/ui";
import { getUsuario } from "@/lib/auth";
import { concursosDoAluno } from "@/lib/concurso-aluno";
import { concursosDoCronograma, dataBR, eventosVisiveis, faseAtual, hojeSP, proximoEvento, type ConcursoCronograma } from "@/lib/cronograma";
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
 * Escolha do concurso: cada um leva ao seu cronograma (/noticias/cronograma/<concurso>), link que o Google segue.
 * Logado com concurso vai direto ao cronograma dele (com ?concurso=todos vê a escolha, com o seu primeiro).
 * ?concurso=<concurso ou órgão> (links antigos) abre o cronograma dele.
 */
async function Lista({ searchParams }: { searchParams: PageProps<"/noticias">["searchParams"] }) {
  const sp = await searchParams;
  const daUrl = typeof sp.concurso === "string" ? sp.concurso : "";
  const lista = await concursosDoCronograma();
  const antigo = daUrl && daUrl !== "todos" ? lista.find((c) => c.id === daUrl || c.orgaoId === daUrl)?.id : undefined;
  if (antigo) redirect(`/noticias/cronograma/${antigo}`);
  // Logado com concurso escolhido vai direto ao cronograma dele; ?concurso=todos ("Todos os concursos") mostra a escolha.
  const meu = await concursoDoAluno(lista);
  if (meu && daUrl !== "todos") redirect(`/noticias/cronograma/${meu}`);

  const [hoje, eventos, noticias] = await Promise.all([hojeSP(), eventosVisiveis(), noticiasPublicadas()]);
  const ordenados = [...lista].sort((a, b) => Number(b.id === meu) - Number(a.id === meu));
  return (
    <>
      <RegistrarConcurso />
      {ordenados.length > 0 ? (
        <section aria-labelledby="escolha" className="flex flex-col gap-4">
          <h2 id="escolha" className="text-xl font-semibold">Escolha o concurso</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ordenados.map((c) => {
              const deste = eventos.filter((e) => e.concursoId === c.id);
              const proximo = proximoEvento(deste, hoje);
              return (
                <li key={c.id}>
                  <Link
                    href={`/noticias/cronograma/${c.id}`}
                    className="flex h-full flex-col gap-1.5 rounded-xl border border-line bg-surface p-4 transition-colors hover:bg-line focus-visible:ring-2 focus-visible:ring-grafico focus-visible:outline-none"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-base font-semibold">{nomeConcurso(c)}</span>
                      {c.id === meu && <Badge className="border-transparent bg-tag-soft text-tag-text">Seu concurso</Badge>}
                    </span>
                    <span className="text-sm text-muted">{c.cargos.map((e) => e.cargo).join(", ")}</span>
                    <span className="text-sm tabular-nums">
                      {deste.length === 0
                        ? "Datas a caminho"
                        : proximo
                          ? `Próximo: ${proximo.titulo}${proximo.precisao === "dia" ? `, ${dataBR(proximo.data)}` : ""}`
                          : faseAtual(deste, hoje)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <Cartao className="max-w-[880px] p-6 text-muted">Os cronogramas estão a caminho.</Cartao>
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
      <Skeleton className="h-7 w-48" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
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
            Cronograma dos concursos
          </h1>
          <p className="text-muted">
            Escolha o concurso para ver as datas: edital, inscrições, prova e próximas etapas, com a fonte de cada uma.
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
