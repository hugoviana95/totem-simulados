"use server";

import { headers } from "next/headers";
import { exigirUsuario } from "@/lib/auth";
import { buscarPagamento, confirmarPagamento, criarPagamentoPix, mercadoPagoConfigurado } from "@/lib/mercadopago";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export type Pix = { pedido: string; copiaECola: string; qrBase64: string | null; expiraEm: string } | { erro: string };

const MINUTOS = 30;

async function origem() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Gera (ou reaproveita, se ainda vale) o Pix do aluno logado para um simulado pago. */
export async function gerarPix(simuladoId: string): Promise<Pix> {
  const usuario = await exigirUsuario(`/comprar?simulado=${simuladoId}`);
  const db = criarClienteAdmin();
  if (!db || !mercadoPagoConfigurado()) return { erro: "O pagamento ainda não está configurado." };

  const { data: sim } = await db
    .from("simulados")
    .select("id, titulo, gratis, publicado, preco_centavos")
    .eq("id", simuladoId)
    .maybeSingle();
  if (!sim || !sim.publicado || sim.gratis) return { erro: "Este simulado não está à venda." };

  const { data: aberto } = await db
    .from("pedidos")
    .select("id, mp_pagamento_id, pix_copia_e_cola, pix_expira_em")
    .eq("usuario_id", usuario.id)
    .eq("simulado_id", sim.id)
    .eq("status", "pendente")
    .gt("pix_expira_em", new Date(Date.now() + 2 * 60_000).toISOString())
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (aberto?.mp_pagamento_id && aberto.pix_copia_e_cola) {
    const pg = await buscarPagamento(aberto.mp_pagamento_id);
    return {
      pedido: aberto.id,
      copiaECola: aberto.pix_copia_e_cola,
      qrBase64: pg?.point_of_interaction?.transaction_data?.qr_code_base64 ?? null,
      expiraEm: aberto.pix_expira_em!,
    };
  }

  const expiraEm = new Date(Date.now() + MINUTOS * 60_000);
  const { data: pedido, error } = await db
    .from("pedidos")
    .insert({ usuario_id: usuario.id, simulado_id: sim.id, valor_centavos: sim.preco_centavos, status: "pendente", pix_expira_em: expiraEm.toISOString() })
    .select("id")
    .single();
  if (error || !pedido) return { erro: "Não foi possível criar o pedido. Tente de novo." };

  try {
    const pg = await criarPagamentoPix({
      pedido: pedido.id,
      valorCentavos: sim.preco_centavos,
      descricao: `Totem Simulados · ${sim.titulo}`,
      email: usuario.email,
      notificacao: `${await origem()}/api/mercadopago`,
      expiraEm,
    });
    const dados = pg.point_of_interaction?.transaction_data;
    await db.from("pedidos").update({ mp_pagamento_id: String(pg.id), pix_copia_e_cola: dados?.qr_code ?? null }).eq("id", pedido.id);
    if (!dados?.qr_code) return { erro: "O Mercado Pago não devolveu o Pix. Tente de novo." };
    return { pedido: pedido.id, copiaECola: dados.qr_code, qrBase64: dados.qr_code_base64 ?? null, expiraEm: expiraEm.toISOString() };
  } catch (e) {
    console.error("gerarPix", e);
    await db.from("pedidos").update({ status: "cancelado" }).eq("id", pedido.id);
    const base = "Não foi possível gerar o Pix agora. Tente de novo em instantes.";
    // Só o admin vê o motivo que o Mercado Pago devolveu (para configurar a conta).
    const motivo = e instanceof Error ? e.message.slice(0, 300) : String(e);
    return { erro: usuario.papel === "admin" ? `${base} (admin: ${motivo})` : base };
  }
}

/** Situação do pedido do aluno logado. Confere no Mercado Pago, caso o aviso ainda não tenha chegado. */
export async function situacaoPedido(pedidoId: string): Promise<"pago" | "pendente"> {
  const usuario = await exigirUsuario();
  const db = criarClienteAdmin();
  if (!db) return "pendente";
  const { data: pedido } = await db
    .from("pedidos")
    .select("status, mp_pagamento_id")
    .eq("id", pedidoId)
    .eq("usuario_id", usuario.id)
    .maybeSingle();
  if (!pedido) return "pendente";
  if (pedido.status === "pago") return "pago";
  if (pedido.mp_pagamento_id && (await confirmarPagamento(pedido.mp_pagamento_id)) === "pago") return "pago";
  return "pendente";
}
