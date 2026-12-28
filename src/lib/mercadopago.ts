import "server-only";
import { after } from "next/server";
import { enviarCompraMeta } from "@/lib/meta-capi";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/**
 * Pix pelo Mercado Pago (API de pagamentos). MERCADOPAGO_ACCESS_TOKEN só no servidor.
 * O acesso é liberado quando o pagamento aparece como "approved" na própria API do
 * Mercado Pago (o webhook só avisa; a confirmação sempre vem de uma consulta à API).
 */
const API = "https://api.mercadopago.com/v1/payments";

export type PagamentoMP = {
  id: number;
  status: string;
  status_detail?: string;
  external_reference: string | null;
  transaction_amount: number;
  date_of_expiration: string | null;
  point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string } };
};

function token() {
  return process.env.MERCADOPAGO_ACCESS_TOKEN ?? null;
}

export function mercadoPagoConfigurado() {
  return Boolean(token());
}

export async function criarPagamentoPix(p: {
  pedido: string;
  valorCentavos: number;
  descricao: string;
  email: string;
  notificacao: string;
  expiraEm: Date;
}): Promise<PagamentoMP> {
  const r = await fetch(API, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", "X-Idempotency-Key": p.pedido },
    body: JSON.stringify({
      transaction_amount: p.valorCentavos / 100,
      description: p.descricao,
      payment_method_id: "pix",
      payer: { email: p.email },
      external_reference: p.pedido,
      notification_url: p.notificacao,
      date_of_expiration: p.expiraEm.toISOString().replace("Z", "-00:00"),
    }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`mercadopago ${r.status}: ${await r.text()}`);
  return r.json();
}

/** Cancela um Pix ainda não pago. Devolve o status final do pagamento no Mercado Pago (ou null se falhou). */
export async function cancelarPagamento(id: string | number): Promise<string | null> {
  const r = await fetch(`${API}/${encodeURIComponent(String(id))}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "cancelled" }),
    cache: "no-store",
  });
  if (r.ok) return ((await r.json()) as PagamentoMP).status ?? "cancelled";
  const pg = await buscarPagamento(id);
  return pg?.status ?? null;
}

export async function buscarPagamento(id: string | number): Promise<PagamentoMP | null> {
  const r = await fetch(`${API}/${encodeURIComponent(String(id))}`, {
    headers: { Authorization: `Bearer ${token()}` },
    cache: "no-store",
  });
  if (!r.ok) console.error("mercadopago: consulta do pagamento", id, r.status);
  return r.ok ? r.json() : null;
}

/** Confere o pagamento na API e, se aprovado e com o valor certo, marca o pedido e libera o acesso. */
export async function confirmarPagamento(id: string | number): Promise<"pago" | "pendente" | "ignorado"> {
  const db = criarClienteAdmin();
  const pg = await buscarPagamento(id);
  if (!db || !pg?.external_reference) {
    if (pg) console.error("mercadopago: pagamento sem pedido", pg.id);
    return "ignorado";
  }
  const { data: pedido } = await db
    .from("pedidos")
    .select("id, usuario_id, simulado_id, valor_centavos, status, tipo, simulados_pacote")
    .eq("id", pg.external_reference)
    .maybeSingle();
  if (!pedido) return "ignorado";
  if (pedido.status === "pago") {
    avisarMeta(pedido.id); // se o envio anterior falhou, tenta de novo (um envio por pedido)
    return "pago";
  }
  if (pg.status !== "approved") {
    console.info("mercadopago: pagamento ainda não aprovado", pg.id, pg.status, pg.status_detail);
    return "pendente";
  }
  if (Math.round(pg.transaction_amount * 100) < pedido.valor_centavos) {
    console.error("mercadopago: valor menor que o pedido", pg.id, pg.transaction_amount, pedido.valor_centavos);
    return "ignorado";
  }
  await db
    .from("pedidos")
    .update({ status: "pago", pago_em: new Date().toISOString(), mp_pagamento_id: String(pg.id) })
    .eq("id", pedido.id);
  if (pedido.usuario_id) {
    // Pacote libera todos os simulados dele; o que o aluno já tinha continua como estava.
    const ids: string[] = pedido.tipo === "pacote" ? (pedido.simulados_pacote ?? []) : [pedido.simulado_id];
    await db
      .from("acessos")
      .upsert(
        ids.map((simulado_id) => ({ usuario_id: pedido.usuario_id, simulado_id, origem: "compra" })),
        { ignoreDuplicates: true },
      );
  }
  avisarMeta(pedido.id);
  return "pago";
}

/** Compra para a Meta pela API de Conversões, depois da resposta: falha ou demora não afetam a liberação. */
function avisarMeta(pedidoId: string) {
  try {
    after(() => enviarCompraMeta(pedidoId));
  } catch {
    // Fora de uma requisição (script): não envia.
  }
}
