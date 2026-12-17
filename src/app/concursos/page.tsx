import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListaConcursos } from "@/components/lista-concursos";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";

export const metadata: Metadata = { title: "Concursos" };

async function ListaComBusca({ searchParams }: Pick<PageProps<"/concursos">, "searchParams">) {
  const { q } = await searchParams;
  return <ListaConcursos termoInicial={typeof q === "string" ? q : ""} />;
}

export default function ConcursosPage({ searchParams }: PageProps<"/concursos">) {
  return (
    <>
      <SiteHeader />
      <main>
        <Container className="flex flex-col gap-8 pt-10 pb-16">
          <nav aria-label="Caminho" className="text-sm text-muted">
            <Link href="/" className="hover:text-fg">Início</Link> / <span className="text-fg">Concursos</span>
          </nav>
          <div className="flex flex-col gap-2">
            <h1 className="text-[32px] font-bold tracking-tight">Concursos</h1>
            <p className="max-w-[640px] text-muted">
              Escolha o concurso que você vai fazer para ver as matérias cobradas, a banca, as notas de corte anteriores e
              os simulados disponíveis.
            </p>
          </div>
          <Suspense fallback={<ListaConcursos />}>
            <ListaComBusca searchParams={searchParams} />
          </Suspense>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
