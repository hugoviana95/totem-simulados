import type { Metadata } from "next";
import { Suspense } from "react";
import { EsqueletoLista } from "@/components/carregando";
import { Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { catalogo } from "@/lib/catalogo";
import { Entrada } from "./entrada";

export const metadata: Metadata = { title: "Começar", robots: { index: false } };

/** Entrada guiada do aluno novo: escolhe o concurso, vê o que ganha e vai para o Simulado 1 grátis. */
async function Conteudo() {
  await exigirUsuario("/comecar");
  const { editais, simulados } = await catalogo();
  const porId = new Map(simulados.map((s) => [s.id, s]));
  const opcoes = editais.map((e) => ({
    id: e.id,
    orgaoCurto: e.orgaoCurto,
    orgao: e.orgao,
    orgaoId: e.orgaoId,
    status: e.status,
    situacao: e.situacao,
    etiqueta: e.etiqueta,
    cargo: e.cargo,
    banca: e.banca,
    uf: e.uf,
    dataProva: e.dataProva,
    temSimulado: e.simulados.length > 0,
    // O grátis da conta: o 1º simulado deste concurso.
    gratis: (() => {
      const s = porId.get(e.simulados[0]);
      return s ? { id: s.id, titulo: s.titulo, questoes: s.materias.reduce((t, m) => t + m.questoes, 0), duracaoMin: s.duracaoMin } : null;
    })(),
  }));
  return <Entrada opcoes={opcoes} />;
}

export default function ComecarPage() {
  return (
    <>
      <main>
        <Container className="flex justify-center pt-8 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
