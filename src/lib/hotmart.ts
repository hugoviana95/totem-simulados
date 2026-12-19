import "server-only";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/** Link do checkout: o produto próprio do simulado, ou o produto geral dos simulados pagos. */
export async function linkHotmart(simulado: string): Promise<string | null> {
  const db = criarClienteAdmin();
  if (!db) return null;
  const [{ data: proprio }, { data: geral }] = await Promise.all([
    db.from("simulados").select("hotmart_checkout").eq("id", simulado).maybeSingle(),
    db.from("configuracoes").select("valor").eq("chave", "hotmart_checkout").maybeSingle(),
  ]);
  return proprio?.hotmart_checkout || geral?.valor || null;
}
