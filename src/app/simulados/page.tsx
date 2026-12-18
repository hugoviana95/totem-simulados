import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Container } from "@/components/ui";
import { buscaDeSimulados } from "@/lib/busca-simulados";
import { EscolhaVaga } from "./escolha";
import { SimuladosDaVaga } from "./vaga";

export const metadata: Metadata = { title: "Simulados" };

/**
 * Dois passos: sem ?cargo, o aluno escolhe o edital e a vaga;
 * com ?cargo=<id>, vê os simulados disponíveis daquela vaga.
 */
async function Conteudo({ searchParams }: Pick<PageProps<"/simulados">, "searchParams">) {
  const [{ cargo }, { itens, carreiras, exemplo }] = await Promise.all([searchParams, buscaDeSimulados()]);
  const vaga = typeof cargo === "string" ? itens.find((i) => i.id === cargo) : undefined;

  if (vaga) {
    return (
      <>
        <Titulo texto="Simulados" sub="Escolha um simulado para começar." />
        <SimuladosDaVaga vaga={vaga} />
      </>
    );
  }
  return (
    <>
      <Titulo texto="Simulados" sub="Primeiro, escolha o edital e a vaga que você quer disputar." />
      <EscolhaVaga itens={itens} carreiras={carreiras} exemplo={exemplo} />
    </>
  );
}

function Titulo({ texto, sub }: { texto: string; sub: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-[32px] font-bold tracking-tight">{texto}</h1>
      <p className="text-muted">{sub}</p>
    </div>
  );
}

export default function SimuladosPage({ searchParams }: PageProps<"/simulados">) {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Simulados" }]} />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <Suspense fallback={<p className="text-sm text-muted">Carregando...</p>}>
            <Conteudo searchParams={searchParams} />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
