"use server";

import { refresh } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export async function marcarResolvido(id: number, resolvido: boolean) {
  await exigirAdmin();
  const supabase = await criarClienteServidor();
  await supabase.rpc("resolver_erro", { p_id: id, p_resolvido: resolvido });
  refresh();
}
