import "server-only";
import { criarClienteAdmin } from "./supabase/admin";

/**
 * O admin acessa qualquer simulado (o painel já mostra todos como liberados para ele), mas as regras do banco
 * só abrem as questões com uma linha em `acessos`. Aqui a linha é criada como cortesia, no servidor,
 * só para quem o servidor leu como admin em `perfis`. Devolve false se não conseguiu.
 */
export async function liberarParaAdmin(usuarioId: string, simuladoId: string) {
  const db = criarClienteAdmin();
  if (!db) return false;
  const { error } = await db
    .from("acessos")
    .upsert({ usuario_id: usuarioId, simulado_id: simuladoId, origem: "cortesia" }, { onConflict: "usuario_id,simulado_id", ignoreDuplicates: true });
  return !error;
}
