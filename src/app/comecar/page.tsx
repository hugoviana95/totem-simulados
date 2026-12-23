import type { Metadata } from "next";
import { Suspense } from "react";
import { EsqueletoLista } from "@/components/carregando";
import { AreaLogada } from "@/components/app-header";
import { Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { catalogo } from "@/lib/catalogo";
import { Entrada } from "./entrada";

export const metadata: Metadata = { title: "Começar" };

/** Entrada guiada do aluno novo: escolhe o concurso, vê o que ganha e vai para o teste grátis. */
async function Conteudo() {
  await exigirUsuario("/comecar");
  const { editais, exemplo } = await catalogo();
  const opcoes = editais.map((e) => ({
    id: e.id,
    orgaoCurto: e.orgaoCurto,
    cargo: e.cargo,
    banca: e.banca,
    uf: e.uf,
    dataProva: e.dataProva,
    temSimulado: e.simulados.length > 0,
  }));
  return <Entrada opcoes={opcoes} exemplo={exemplo ? { id: exemplo.id, questoes: exemplo.materias.reduce((t, m) => t + m.questoes, 0), duracaoMin: exemplo.duracaoMin } : null} />;
}

export default function ComecarPage() {
  return (
    <>
      <AreaLogada>
      <main>
        <Container className="flex justify-center pt-8 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </AreaLogada>
    </>
  );
}
