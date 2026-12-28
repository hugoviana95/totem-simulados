"use server";

import { headers } from "next/headers";
import { exigirUsuario } from "@/lib/auth";
import { buscarPagamento, confirmarPagamento, criarPagamentoPix, mercadoPagoConfigurado } from "@/lib/mercadopago";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import type { FaseEdital } from "@/lib/dados";
import { cotarPacote } from "@/lib/pacotes";

export type Pix = { pedido: string; copiaECola: string; qrBase64: string | null; expiraEm: string } | { erro: string };

const MINUTOS = 30;

async function origem() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

type Usuario = Awaited<ReturnType<typeof exigirUsuario>>;
type Item = {
  /** Campos do pedido (avulso: simulado_id; pacote: tipo, cargo_id, fase, simulados_pacote). */
  campos: Record<string, unknown>;
  /** Filtro do pedido pendente que pode ser reaproveitado. */
  filtro: Record<string, string>;
  valorCentavos: number;
  descricao: string;
};

/** Cria (ou reaproveita, se ainda vale e tem o mesmo valor) o pedido e o Pix. */
async function pixDoItem(usuario: Usuario, item: Item): Promise<Pix> {
  const db = criarClienteAdmin();
  if (!db || !mercadoPagoConfigurado()) return { erro: "O pagamento ainda não está configurado." };

  let busca = db
    .from("pedidos")
    .select("id, mp_pagamento_id, pix_copia_e_cola, pix_expira_em")
    .eq("usuario_id", usuario.id)
    .eq("status", "pendente")
    .eq("valor_centavos", item.valorCentavos)
    .gt("pix_expira_em", new Date(Date.now() + 2 * 60_000).toISOString());
  for (const [k, v] of Object.entries(item.filtro)) busca = busca.eq(k, v);
  const { data: aberto } = await busca.order("criado_em", { ascending: false }).limit(1).maybeSingle();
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
    .insert({ ...item.campos, usuario_id: usuario.id, valor_centavos: item.valorCentavos, status: "pendente", pix_expira_em: expiraEm.toISOString() })
    .select("id")
    .single();
  if (error || !pedido) return { erro: "Não foi possível criar o pedido. Tente de novo." };

  try {
    const pg = await criarPagamentoPix({
      pedido: pedido.id,
      valorCentavos: item.valorCentavos,
      descricao: item.descricao,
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

/** Pix de um simulado avulso. */
export async function gerarPix(simuladoId: string): Promise<Pix> {
  const usuario = await exigirUsuario(`/comprar?simulado=${simuladoId}`);
  const db = criarClienteAdmin();
  if (!db) return { erro: "O pagamento ainda não está configurado." };
  const { data: sim } = await db
    .from("simulados")
    .select("id, titulo, gratis, publicado, preco_centavos")
    .eq("id", simuladoId)
    .maybeSingle();
  if (!sim || !sim.publicado || sim.gratis) return { erro: "Este simulado não está à venda." };
  return pixDoItem(usuario, {
    campos: { simulado_id: sim.id },
    filtro: { simulado_id: sim.id },
    valorCentavos: sim.preco_centavos,
    descricao: `Totem Simulados · ${sim.titulo}`,
  });
}

/** Pix de um pacote. Simulados e valor vêm de cotarPacote (servidor), na hora do pedido; o pedido grava a lista. */
export async function gerarPixPacote(cargoId: string, fase: FaseEdital): Promise<Pix> {
  const usuario = await exigirUsuario(`/comprar?pacote=${cargoId}&fase=${fase}`);
  const cotacao = await cotarPacote(usuario.id, cargoId, fase);
  if (!cotacao) return { erro: "Este pacote não está à venda para a sua conta." };
  const ids = cotacao.pacote.simulados.map((s) => s.id);
  return pixDoItem(usuario, {
    campos: { tipo: "pacote", cargo_id: cargoId, fase, simulados_pacote: ids },
    // Só reaproveita o Pix aberto se for a mesma lista de simulados.
    filtro: { tipo: "pacote", cargo_id: cargoId, fase, simulados_pacote: `{${ids.join(",")}}` },
    valorCentavos: cotacao.precoCentavos,
    descricao: `Totem Simulados · Pacote ${fase === "pre-edital" ? "pré" : "pós"}-edital (${cotacao.pacote.simulados.length} simulados)`,
  });
}

/** "Quero mais um simulado deste concurso". */
export async function pedirMaisSimulado(cargoId: string, fase: FaseEdital): Promise<{ ok: boolean }> {
  await exigirUsuario();
  const db = await criarClienteServidor();
  const { error } = await db.rpc("pedir_mais_simulado", { p_cargo: cargoId, p_fase: fase });
  return { ok: !error };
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
