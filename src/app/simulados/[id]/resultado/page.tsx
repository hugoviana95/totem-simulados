import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { SIMULADOS, getQuestoes, getSimulado } from "@/lib/dados";
import { Resultado } from "./resultado";

export function generateStaticParams() {
  return SIMULADOS.filter((s) => s.status !== "em-breve").map((s) => ({ id: s.id }));
}

export const metadata: Metadata = { title: "Resultado" };

export default async function ResultadoPage({ params }: PageProps<"/simulados/[id]/resultado">) {
  const { id } = await params;
  const simulado = getSimulado(id);
  if (!simulado || simulado.status === "em-breve") notFound();

  // Prévia: a correção roda no navegador. No produto real, vem pronta do servidor.
  return (
    <>
      <AppHeader
        caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: `${simulado.concursoCurto} · ${simulado.titulo}` }, { rotulo: "Resultado" }]}
      />
      <Resultado simulado={simulado} questoes={getQuestoes(simulado)} />
    </>
  );
}
