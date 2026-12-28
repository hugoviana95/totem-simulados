import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { COOKIE_CONSENTIMENTO, PIXEL_ID } from "@/lib/pixel";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/**
 * Compra avisada à Meta pelo nosso servidor (API de Conversões), para contar também quem paga
 * no app do banco e fecha a página. META_CAPI_TOKEN só no servidor; sem ele, nada é enviado.
 * META_CAPI_TESTE (opcional): código de teste do Gerenciador de Eventos, para ver os eventos na aba Testar eventos.
 */
const VERSAO = "v26.0";

export type Rastreio = { fbp?: string; fbc?: string; ip?: string; ua?: string; url?: string };

const sha256 = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");

/**
 * Na hora de gerar o Pix: o que o navegador tem para a Meta juntar a compra ao anúncio.
 * Só com o aceite do aviso de cookies; sem ele, devolve null e a compra não vai para a Meta pelo servidor.
 */
export async function rastreioDaCompra(): Promise<Rastreio | null> {
  if (!process.env.META_CAPI_TOKEN) return null; // sem envio, não guarda nada
  const c = await cookies();
  if (c.get(COOKIE_CONSENTIMENTO)?.value !== "sim") return null;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return {
    fbp: c.get("_fbp")?.value,
    fbc: c.get("_fbc")?.value,
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined,
    ua: h.get("user-agent") ?? undefined,
    url: host ? `https://${host}/comprar` : undefined,
  };
}

/**
 * Apaga o rastreio (IP, navegador, cookies da Meta) dos pedidos que não vão mais ser avisados:
 * Pix vencido ou cancelado sem pagamento, e pagos há mais de 7 dias (a Meta não aceita evento mais antigo).
 * Roda ao gerar um Pix e a cada aviso do Mercado Pago. Nunca lança erro.
 */
export async function limparRastreios() {
  const db = criarClienteAdmin();
  if (!db) return;
  const agora = new Date();
  const seteDias = new Date(agora.getTime() - 7 * 86_400_000).toISOString();
  await Promise.all([
    db.from("pedidos").update({ rastreio: null }).not("rastreio", "is", null).eq("status", "cancelado"),
    db
      .from("pedidos")
      .update({ rastreio: null })
      .not("rastreio", "is", null)
      .eq("status", "pendente")
      .lt("pix_expira_em", agora.toISOString()),
    db.from("pedidos").update({ rastreio: null }).not("rastreio", "is", null).eq("status", "pago").lt("pago_em", seteDias),
  ]).catch((e) => console.error("limpar rastreios", e));
}

/**
 * Envia o Purchase de um pedido pago, uma vez por pedido (marca meta_compra_em antes de enviar).
 * Mesmo event_id do navegador (compra:<pedido>): a Meta junta os dois. Nunca lança erro.
 */
export async function enviarCompraMeta(pedidoId: string) {
  const token = process.env.META_CAPI_TOKEN;
  const db = criarClienteAdmin();
  if (!token || !db) return;
  try {
    const { data: p } = await db
      .from("pedidos")
      .update({ meta_compra_em: new Date().toISOString() })
      .eq("id", pedidoId)
      .eq("status", "pago")
      .is("meta_compra_em", null)
      .not("rastreio", "is", null)
      .select("id, usuario_id, tipo, simulado_id, cargo_id, fase, valor_centavos, pago_em, rastreio")
      .maybeSingle();
    if (!p) return; // já enviado, não pago ou sem aceite de cookies
    const r = (p.rastreio ?? {}) as Rastreio;
    const { data: perfil } = p.usuario_id
      ? await db.from("perfis").select("email").eq("id", p.usuario_id).maybeSingle()
      : { data: null };
    const conteudo = p.tipo === "pacote" ? `pacote:${p.cargo_id}:${p.fase}` : p.simulado_id;
    const evento = {
      event_name: "Purchase",
      event_time: Math.floor(Date.parse(p.pago_em ?? new Date().toISOString()) / 1000),
      event_id: `compra:${p.id}`,
      action_source: "website",
      event_source_url: r.url,
      user_data: {
        ...(perfil?.email ? { em: [sha256(perfil.email)] } : {}),
        ...(p.usuario_id ? { external_id: [sha256(p.usuario_id)] } : {}),
        ...(r.fbp ? { fbp: r.fbp } : {}),
        ...(r.fbc ? { fbc: r.fbc } : {}),
        ...(r.ip ? { client_ip_address: r.ip } : {}),
        ...(r.ua ? { client_user_agent: r.ua } : {}),
      },
      custom_data: { value: p.valor_centavos / 100, currency: "BRL", content_ids: [conteudo], content_type: "product" },
    };
    const corpo: Record<string, unknown> = { data: [evento] };
    if (process.env.META_CAPI_TESTE) corpo.test_event_code = process.env.META_CAPI_TESTE;
    const res = await fetch(`https://graph.facebook.com/${VERSAO}/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (res.ok) {
      // Enviado: o IP, o navegador e os cookies da Meta saem do pedido.
      await db.from("pedidos").update({ rastreio: null }).eq("id", p.id);
    } else {
      console.error("meta capi", res.status, (await res.text()).slice(0, 300));
      // Deixa tentar de novo num próximo aviso do Mercado Pago ou na próxima consulta da tela.
      await db.from("pedidos").update({ meta_compra_em: null }).eq("id", p.id);
    }
  } catch (e) {
    console.error("meta capi", e instanceof Error ? e.message : e);
    await db.from("pedidos").update({ meta_compra_em: null }).eq("id", pedidoId);
  }
}
