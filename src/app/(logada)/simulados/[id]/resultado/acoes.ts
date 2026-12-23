"use server";

import { updateTag } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { TIPOS_ERRO } from "./tipos-erro";

export type Retorno = { ok?: boolean; erro?: string };

/** Estrelas (1 a 5) e comentário opcional. O banco confere se o aluno entregou o simulado. */
export async function avaliarSimulado(simuladoId: string, estrelas: number, comentario: string): Promise<Retorno> {
  await exigirUsuario(`/simulados/${simuladoId}/resultado`);
  if (!Number.isInteger(estrelas) || estrelas < 1 || estrelas > 5) return { erro: "Escolha de 1 a 5 estrelas." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("avaliar_simulado", {
    p_simulado: simuladoId,
    p_estrelas: estrelas,
    p_comentario: comentario.slice(0, 500),
  });
  if (error) return { erro: "Não deu para salvar a avaliação. Tente de novo." };
  updateTag("catalogo");
  return { ok: true };
}

export async function reportarErro(questaoId: string, tipo: string, descricao: string): Promise<Retorno> {
  await exigirUsuario("/painel");
  if (!(tipo in TIPOS_ERRO)) return { erro: "Escolha o tipo do problema." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("reportar_erro", {
    p_questao: questaoId,
    p_tipo: tipo,
    p_descricao: descricao.slice(0, 1000),
  });
  if (error) {
    return { erro: error.message.includes("muitos") ? "Você já reportou muitos erros hoje." : "Não deu para enviar. Tente de novo." };
  }
  return { ok: true };
}
