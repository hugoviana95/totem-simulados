"use server";

import { refresh } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export type Curadoria = "pendente" | "aprovada" | "excluida";

/** Muda o status de curadoria de uma questão. Só admin; grava quem e quando. */
export async function curarQuestao(id: string, status: Curadoria): Promise<{ erro?: string }> {
  const admin = await exigirAdmin();
  if (!["pendente", "aprovada", "excluida"].includes(status)) return { erro: "Status inválido." };
  const db = criarClienteAdmin();
  if (!db) return { erro: "Falta a SUPABASE_SECRET_KEY no servidor." };
  const { error } = await db
    .from("questoes")
    .update({ curadoria: status, curadoria_em: new Date().toISOString(), curadoria_por: admin.id, curadoria_nota: null })
    .eq("id", id);
  if (error) return { erro: `Não foi possível salvar: ${error.message}` };
  refresh();
  return {};
}
