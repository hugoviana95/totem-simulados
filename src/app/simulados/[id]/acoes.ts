"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type RespostaParaSalvar = {
  questao_id: string;
  letra: string | null;
  revisar: boolean;
  /** Total acumulado de segundos na questão (não um incremento). */
  tempo_seg: number;
};

/** Grava as respostas da tentativa em andamento (chamado periodicamente pela prova). */
export async function salvarRespostas(tentativaId: string, respostas: RespostaParaSalvar[]) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_respostas", { p_tentativa: tentativaId, p_respostas: respostas });
  return error ? { erro: error.message } : { ok: true as const };
}

/** Sair no meio da prova: apaga a tentativa em andamento (respostas e tempo). */
export async function descartarTentativa(tentativaId: string) {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("descartar_tentativa", { p_tentativa: tentativaId });
  return error ? { erro: error.message } : { ok: true as const };
}

/** Salva o que falta, corrige no servidor e fecha a tentativa. */
export async function entregarTentativa(tentativaId: string, respostas: RespostaParaSalvar[]) {
  const supabase = await criarClienteServidor();
  const salvar = await supabase.rpc("salvar_respostas", { p_tentativa: tentativaId, p_respostas: respostas });
  if (salvar.error && !salvar.error.message.includes("tentativa_entregue")) return { erro: salvar.error.message };
  const { error } = await supabase.rpc("entregar_tentativa", { p_tentativa: tentativaId });
  return error ? { erro: error.message } : { ok: true as const };
}

/** Libera um simulado pago usando créditos e abre a prova. */
export async function liberarComCredito(form: FormData) {
  const id = String(form.get("simulado") ?? "");
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("liberar_simulado", { p_simulado: id });
  if (error?.message.includes("saldo_insuficiente")) redirect("/comprar");
  if (error) throw error;
  redirect(`/simulados/${id}`);
}
