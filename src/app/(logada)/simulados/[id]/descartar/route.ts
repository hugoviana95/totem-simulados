import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Descarte da tentativa quando a página da prova é fechada ou recarregada.
 * Chamado com navigator.sendBeacon (corpo = id da tentativa); a RPC confere o usuário logado.
 */
export async function POST(request: Request) {
  const tentativaId = (await request.text()).trim();
  if (!/^[0-9a-f-]{36}$/i.test(tentativaId)) return new Response(null, { status: 400 });
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("descartar_tentativa", { p_tentativa: tentativaId });
  return new Response(null, { status: error ? 500 : 204 });
}
