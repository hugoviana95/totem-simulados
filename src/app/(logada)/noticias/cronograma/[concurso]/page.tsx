import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CronogramaConcurso, nomeConcurso } from "@/components/cronograma-concurso";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/shadcn/button";
import { SeguirConcurso } from "@/components/seguir-concurso";
import { Skeleton } from "@/components/shadcn/skeleton";
import { Container } from "@/components/ui";
import { concursosComCronograma, concursosDoCronograma, diasEntre, eventosVisiveis, hojeSP } from "@/lib/cronograma";
import { noticiasPublicadas } from "@/lib/noticias";
import { SITE_URL } from "@/lib/site";

/**
 * Cronograma público de um concurso (/noticias/cronograma/pm-sp-2027): a página que o Google indexa
 * para "cronograma concurso <órgão>". Texto no HTML do servidor; datas lidas a cada visita.
 */

async function concurso(id: string) {
  return (await concursosDoCronograma()).find((c) => c.id === id) ?? null;
}

export async function generateStaticParams() {
  const lista = await concursosDoCronograma();
  return lista.length ? lista.map((c) => ({ concurso: c.id })) : [{ concurso: "exemplo" }];
}

export async function generateMetadata({ params }: PageProps<"/noticias/cronograma/[concurso]">): Promise<Metadata> {
  const { concurso: id } = await params;
  const [c, comDatas] = await Promise.all([concurso(id), concursosComCronograma()]);
  if (!c) return { title: "Cronograma", robots: { index: false, follow: false } };
  const nome = nomeConcurso(c);
  const titulo = `Cronograma do concurso ${nome}`;
  const descricao = `Datas do concurso ${c.orgao} (${c.cargos.map((e) => e.cargo).join(", ")}): edital, inscrições, prova e próximas etapas, com a fonte de cada data.`;
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: `/noticias/cronograma/${c.id}` },
    openGraph: { title: titulo, description: descricao, url: `${SITE_URL}/noticias/cronograma/${c.id}` },
    // Sem nenhuma data publicada, a página existe mas fica fora do Google.
    ...(comDatas.includes(c.id) ? {} : { robots: { index: false, follow: true } }),
  };
}

async function Corpo({ params }: { params: PageProps<"/noticias/cronograma/[concurso]">["params"] }) {
  const { concurso: id } = await params;
  const [lista, eventos, noticias] = await Promise.all([concursosDoCronograma(), eventosVisiveis(id), noticiasPublicadas()]);
  const c = lista.find((x) => x.id === id);
  if (!c) notFound();
  const hoje = await hojeSP();
  const prova = eventos.find((e) => e.tipo === "prova" && e.situacao === "marcado" && e.precisao === "dia" && e.data >= hoje);
  const dias = prova ? diasEntre(hoje, prova.data) : null;
  const meta = [c.orgaoCurto, c.cargos.map((e) => e.cargo).join(", "), dias == null ? null : dias === 0 ? "prova hoje" : `${dias} ${dias === 1 ? "dia" : "dias"} para a prova`];
  return (
    <>
      <SeguirConcurso pagina={c.id} concursoDoCargo={Object.fromEntries(lista.flatMap((x) => x.cargos.map((e) => [e.id, x.id])))} />
      <Button asChild variant="ghost" size="sm" className="-ml-2 self-start text-muted">
        <Link href="/noticias?concurso=todos">
          <ArrowLeft aria-hidden="true" />
          Todos os concursos
        </Link>
      </Button>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">Cronograma do concurso {nomeConcurso(c)}</h1>
        <p className="text-muted tabular-nums">{meta.filter(Boolean).join(" · ")}</p>
      </div>
      <CronogramaConcurso c={c} eventos={eventos} hoje={hoje} noticias={noticias.filter((n) => n.concursoId === c.id)} />
    </>
  );
}

function Carregando() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-28 w-full max-w-[880px]" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-12 w-full max-w-[880px]" />
      ))}
    </div>
  );
}

export default function CronogramaPage({ params }: PageProps<"/noticias/cronograma/[concurso]">) {
  return (
    <main>
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <Suspense fallback={<Carregando />}>
          <Corpo params={params} />
        </Suspense>
      </Container>
    </main>
  );
}
