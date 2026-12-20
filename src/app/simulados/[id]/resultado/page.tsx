import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { cliente, resultadoDoBanco, simuladoDoBanco } from "@/lib/banco";
import { getQuestoes, getSimulado } from "@/lib/dados";
import { Resultado } from "./resultado";
import { SiteFooter } from "@/components/site-header";

export const metadata: Metadata = { title: "Resultado" };

async function Conteudo({ params }: { params: PageProps<"/simulados/[id]/resultado">["params"] }) {
  const { id } = await params;
  const doBanco = await simuladoDoBanco(id);

  if (!doBanco) {
    // Prévia: a correção roda no navegador com o gabarito do arquivo/exemplo.
    const simulado = getSimulado(id);
    if (!simulado || simulado.status === "em-breve") notFound();
    return (
      <>
        <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: `${simulado.concursoCurto} · ${simulado.titulo}` }, { rotulo: "Resultado" }]} />
        <Resultado simulado={simulado} questoes={getQuestoes(simulado)} />
        <SiteFooter />
      </>
    );
  }

  // Com banco: a correção já foi feita no servidor na entrega.
  const { simulado } = doBanco;
  const usuario = await exigirUsuario(`/simulados/${id}/resultado`);
  const db = (await cliente())!;
  const [resultado, { data: av }] = await Promise.all([
    resultadoDoBanco(db, usuario.id, id),
    db.from("avaliacoes").select("estrelas, comentario").eq("simulado_id", id).eq("usuario_id", usuario.id).maybeSingle(),
  ]);
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: `${simulado.concursoCurto} · ${simulado.titulo}` }, { rotulo: "Resultado" }]} />
      <Resultado simulado={simulado} questoes={resultado?.questoes ?? []} inicial={resultado?.tentativa ?? null}
        avaliacao={av ? { estrelas: av.estrelas, comentario: av.comentario ?? "" } : null}
      />
      <SiteFooter />
    </>
  );
}

export default function ResultadoPage({ params }: PageProps<"/simulados/[id]/resultado">) {
  return (
    <Suspense fallback={<Container className="py-16 text-muted">Carregando resultado…</Container>}>
      <Conteudo params={params} />
    </Suspense>
  );
}
