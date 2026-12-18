import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Container } from "@/components/ui";
import { buscaDeSimulados } from "@/lib/busca-simulados";
import { BuscaSimulados } from "./busca";

export const metadata: Metadata = { title: "Simulados" };

async function Conteudo() {
  const { itens, exemplo } = await buscaDeSimulados();
  return <BuscaSimulados itens={itens} exemplo={exemplo} />;
}

export default function SimuladosPage() {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Simulados" }]} />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[32px] font-bold tracking-tight">Simulados</h1>
            <p className="text-muted">Procure pelo órgão, cargo, banca ou estado.</p>
          </div>
          <Suspense fallback={<p className="text-sm text-muted">Carregando...</p>}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
