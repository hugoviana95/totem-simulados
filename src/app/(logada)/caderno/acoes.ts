"use server";

import { getUsuario } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/** Ações do caderno de erros. Tudo passa pelas RPCs, que só aceitam questões erradas em tentativa entregue do próprio aluno. */

export type QuestaoCaderno = {
  enunciado: string;
  alternativas: { letra: string; texto: string }[];
  texto: { titulo: string; conteudo: string; fonte: string | null } | null;
};
export type RespostaRevisao = { correta: boolean; gabarito: string; comentario: string | null; etapa: number; proximaRevisao: string | null; arquivada: boolean };

async function db() {
  if (!(await getUsuario())) throw new Error("Entre na sua conta para usar o caderno.");
  return criarClienteServidor();
}

export async function buscarQuestao(questaoId: string): Promise<QuestaoCaderno> {
  const { data, error } = await (await db()).rpc("caderno_questao", { p_questao: questaoId }).single();
  if (error || !data) throw new Error("Não foi possível abrir a questão. Tente de novo.");
  const d = data as { enunciado: string; alternativas: { letra: string; texto: string }[]; texto_titulo: string | null; texto_conteudo: string | null; texto_fonte: string | null };
  return {
    enunciado: d.enunciado,
    alternativas: d.alternativas,
    texto: d.texto_conteudo ? { titulo: d.texto_titulo ?? "Texto", conteudo: d.texto_conteudo, fonte: d.texto_fonte } : null,
  };
}

export async function responderRevisao(questaoId: string, letra: string): Promise<RespostaRevisao> {
  const { data, error } = await (await db()).rpc("responder_revisao", { p_questao: questaoId, p_letra: letra }).single();
  if (error || !data) throw new Error("Não foi possível conferir a resposta. Tente de novo.");
  const d = data as { correta: boolean; gabarito: string; comentario: string | null; etapa: number; proxima_revisao: string | null; arquivada: boolean };
  return { correta: d.correta, gabarito: d.gabarito, comentario: d.comentario, etapa: d.etapa, proximaRevisao: d.proxima_revisao, arquivada: d.arquivada };
}

export async function salvarAnotacao(questaoId: string, regra: string, diagnostico: string | null): Promise<void> {
  const { error } = await (await db()).rpc("salvar_caderno", { p_questao: questaoId, p_regra: regra, p_diagnostico: diagnostico ?? "" });
  if (error) throw new Error("Não foi possível salvar a anotação. Tente de novo.");
}

export async function arquivarQuestao(questaoId: string, arquivar: boolean, reiniciar = false): Promise<void> {
  const { error } = await (await db()).rpc("arquivar_item", { p_questao: questaoId, p_arquivar: arquivar, p_reiniciar: reiniciar });
  if (error) throw new Error(arquivar ? "Não foi possível arquivar. Tente de novo." : "Não foi possível trazer de volta. Tente de novo.");
}

export async function buscarCorrecao(questaoId: string): Promise<{ gabarito: string; comentario: string | null }> {
  const { data, error } = await (await db()).rpc("caderno_correcao", { p_questao: questaoId }).single();
  if (error || !data) throw new Error("Não foi possível abrir a correção. Tente de novo.");
  return data as { gabarito: string; comentario: string | null };
}
