import { timingSafeEqual } from "node:crypto";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/**
 * Webhook da Hotmart (versão 2.0.0). Confere o hottok (cabeçalho X-HOTMART-HOTTOK)
 * com HOTMART_HOTTOK e repassa o evento a hotmart_processar, que libera o acesso na
 * compra aprovada e revoga no reembolso, chargeback ou cancelamento.
 */
function tokenValido(recebido: string | null) {
  const esperado = process.env.HOTMART_HOTTOK;
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  let corpo: Record<string, unknown>;
  try {
    corpo = await req.json();
  } catch {
    return Response.json({ erro: "json_invalido" }, { status: 400 });
  }
  const hottok = req.headers.get("x-hotmart-hottok") ?? (typeof corpo.hottok === "string" ? corpo.hottok : null);
  if (!tokenValido(hottok)) return Response.json({ erro: "nao_autorizado" }, { status: 401 });

  const db = criarClienteAdmin();
  if (!db) return Response.json({ erro: "sem_banco" }, { status: 500 });
  const { data, error } = await db.rpc("hotmart_processar", { p: corpo });
  if (error) {
    console.error("hotmart_processar", error.message);
    return Response.json({ erro: "falha" }, { status: 500 }); // a Hotmart tenta de novo
  }
  return Response.json({ resultado: data });
}
