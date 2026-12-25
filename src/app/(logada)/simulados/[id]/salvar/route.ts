import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Último salvamento quando a página da prova é fechada ou recarregada (navigator.sendBeacon).
 * Corpo: { tentativa, respostas }. A RPC confere o usuário logado e limita o tempo pelo relógio do banco.
 */
export async function POST(request: Request) {
  let corpo: { tentativa?: unknown; respostas?: unknown };
  try {
    corpo = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const { tentativa, respostas } = corpo;
  if (typeof tentativa !== "string" || !/^[0-9a-f-]{36}$/i.test(tentativa) || !Array.isArray(respostas) || respostas.length > 500)
    return new Response(null, { status: 400 });
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_respostas", { p_tentativa: tentativa, p_respostas: respostas });
  return new Response(null, { status: error ? 500 : 204 });
}
