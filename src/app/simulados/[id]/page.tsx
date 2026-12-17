import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SIMULADOS, getQuestoes, getSimulado } from "@/lib/dados";
import { Prova } from "./prova";

export function generateStaticParams() {
  return SIMULADOS.filter((s) => s.status !== "em-breve").map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/simulados/[id]">): Promise<Metadata> {
  const s = getSimulado((await params).id);
  return { title: s ? `${s.concursoCurto} · ${s.titulo}` : "Simulado" };
}

export default async function SimuladoPage({ params }: PageProps<"/simulados/[id]">) {
  const { id } = await params;
  const simulado = getSimulado(id);
  if (!simulado || simulado.status === "em-breve") notFound();

  // O gabarito não vai para o navegador durante a prova.
  const questoes = getQuestoes(simulado).map(({ numero, materia, enunciado, alternativas, textoBase }) => ({
    numero,
    materia,
    enunciado,
    alternativas,
    textoBase,
  }));

  return <Prova simulado={simulado} questoes={questoes} />;
}
