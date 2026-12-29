import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { EsqueletoLista } from "@/components/carregando";
import { Container } from "@/components/ui";
import { getUsuario } from "@/lib/auth";
import { concursosDoAluno } from "@/lib/concurso-aluno";
import { hojeBrasilia } from "@/lib/datas";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { Caderno, type ItemCaderno } from "./caderno";

/** Dia de hoje em São Paulo (fora do render, depois da consulta ao banco). */
function hojeSP() {
  return hojeBrasilia(Date.now());
}

export const metadata: Metadata = { title: "Caderno de erros" };

async function Conteudo() {
  const usuario = await getUsuario();
  if (!usuario) redirect("/entrar?proximo=/caderno");
  const { atual } = await concursosDoAluno(usuario.id);
  const db = await criarClienteServidor();
  const { data, error } = await db.rpc("caderno_erros", { p_cargo: atual?.id ?? null });
  if (error) throw new Error("Não foi possível abrir o caderno de erros.");
  const itens: ItemCaderno[] = (data ?? []).map((l: Record<string, unknown>) => ({
    questaoId: l.questao_id as string,
    simuladoId: l.simulado_id as string,
    simulado: l.simulado_titulo as string,
    errouEm: l.errou_em as string,
    vezes: l.vezes_errou as number,
    disciplina: (l.disciplina as string | null) ?? "",
    subtopico: (l.subtopico as string | null) ?? "",
    assunto: (l.assunto as string | null) ?? "",
    gancho: (l.topico as string | null) ?? "",
    regra: (l.regra as string | null) ?? "",
    diagnostico: (l.diagnostico as ItemCaderno["diagnostico"]) ?? null,
    etapa: l.etapa as number,
    proximaRevisao: l.proxima_revisao as string,
    arquivada: l.arquivada as boolean,
    atualizada: l.atualizada as boolean,
  }));
  return <Caderno itensIniciais={itens} hoje={hojeSP()} />;
}

export default function CadernoPage() {
  return (
    <main>
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <Suspense
          fallback={
            <>
              <h1 className="text-[32px] font-bold tracking-tight">Caderno de erros</h1>
              <EsqueletoLista />
            </>
          }
        >
          <Conteudo />
        </Suspense>
      </Container>
    </main>
  );
}
