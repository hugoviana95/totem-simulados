import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/**
 * Cliente com a chave secreta (ignora RLS). Só para ações de administrador,
 * sempre depois de exigirAdmin(). Nunca importar em código do navegador.
 */
export function criarClienteAdmin() {
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !chave) return null;
  return createClient(SUPABASE_URL, chave, { auth: { autoRefreshToken: false, persistSession: false } });
}
