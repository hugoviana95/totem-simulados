"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/** Grava o concurso (cargo) que o aluno está estudando. A RPC confere o usuário logado. */
export async function definirConcurso(cargo: string | null): Promise<{ erro?: string }> {
  await exigirUsuario("/painel");
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("definir_cargo_alvo", { p_cargo: cargo });
  if (error) return { erro: "Não conseguimos salvar o concurso. Tente de novo." };
  revalidatePath("/painel");
  return {};
}

/** "Estudar para este concurso": grava o concurso e abre o painel já montado com ele (layout e seletor inclusos). */
export async function estudarConcurso(cargo: string): Promise<{ erro?: string }> {
  const r = await definirConcurso(cargo);
  if (r.erro) return r;
  revalidatePath("/", "layout");
  redirect("/painel");
}
