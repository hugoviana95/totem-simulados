"use server";

import { cookies, headers } from "next/headers";
import { exigirUsuario } from "@/lib/auth";
import { buscarPagamento, cancelarPagamento, confirmarPagamento, COOKIE_PIX, criarPagamentoPix, mercadoPagoConfigurado } from "@/lib/mercadopago";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import type { FaseEdital } from "@/lib/dados";
import { cotarPacote } from "@/lib/pacotes";
import { limparRastreios, rastreioDaCompra } from "@/lib/meta-capi";
import { after } from "next/server";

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
  /** Simulados que o pedido libera (para achar Pix pendentes com simulado em comum). */
  simulados: string[];
};

/** Mensagem de erro: o admin vê o motivo técnico junto, para a gente achar a causa. */
function falha(usuario: Usuario, base: string, motivo?: unknown) {
  if (motivo !== undefined) console.error("comprar:", base, motivo);
  const txt = motivo instanceof Error ? motivo.message : motivo == null ? "" : typeof motivo === "string" ? motivo : JSON.stringify(motivo);
  return { erro: usuario.papel === "admin" && txt ? `${base} (admin: ${txt.slice(0, 300)})` : base };
}

/**
 * Pix pendente com algum simulado em comum com o pedido novo (ex.: avulso do Simulado 2 e depois o pacote):
 * cancela no Mercado Pago, para o aluno não pagar duas vezes. Sem simulado em comum, os dois continuam valendo.
 * Se o antigo já foi pago, libera o que ele comprou e devolve "pago" (o novo não é gerado).
 */
async function cancelarPendentesEmComum(db: NonNullable<ReturnType<typeof criarClienteAdmin>>, usuarioId: string, item: Item, manter?: string) {
  const { data: pendentes } = await db
    .from("pedidos")
    .select("id, tipo, simulado_id, simulados_pacote, mp_pagamento_id")
    .eq("usuario_id", usuarioId)
    .eq("status", "pendente");
  for (const p of pendentes ?? []) {
    if (p.id === manter) continue;
    const ids: string[] = p.tipo === "pacote" ? (p.simulados_pacote ?? []) : [p.simulado_id];
    if (!ids.some((id) => item.simulados.includes(id))) continue;
    if (!p.mp_pagamento_id) {
      await db.from("pedidos").update({ status: "cancelado", rastreio: null }).eq("id", p.id).eq("status", "pendente");
      continue;
    }
    const status = await cancelarPagamento(p.mp_pagamento_id).catch(() => null);
    if (status === "approved") {
      await confirmarPagamento(p.mp_pagamento_id);
      return "pago" as const;
    }
    // Cancelado (ou já expirado): o pedido sai. Outra falha não trava a compra nova.
    if (status === "cancelled" || status === "rejected" || status === "expired")
      await db.from("pedidos").update({ status: "cancelado", rastreio: null }).eq("id", p.id).eq("status", "pendente");
    else console.error("comprar: não deu para cancelar o Pix", p.id, status);
  }
  return null;
}

/** Cria (ou reaproveita, se ainda vale e tem o mesmo valor) o pedido e o Pix. */
/** Marca o navegador de quem gerou um Pix: por 24 h o proxy confere os pendentes no Mercado Pago. */
async function marcarPixGerado() {
  (await cookies()).set(COOKIE_PIX, "1", { maxAge: 24 * 3600, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
}

/**
 * Pix do item. Com soAberto, só devolve o Pix pendente que ainda vale (null se não houver), sem criar
 * nem cancelar nada: a tela de compra usa isso ao abrir, para já mostrar e conferir o Pix gerado antes.
 */
async function pixDoItem(usuario: Usuario, item: Item, soAberto = false): Promise<Pix | null> {
  after(limparRastreios);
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
  const { data: aberto, error: erroBusca } = await busca.order("criado_em", { ascending: false }).limit(1).maybeSingle();
  if (erroBusca) console.error("comprar: busca do pedido aberto", erroBusca);
  if (soAberto && !(aberto?.mp_pagamento_id && aberto.pix_copia_e_cola)) return null;
  const jaPago = soAberto ? null : await cancelarPendentesEmComum(db, usuario.id, item, aberto?.id);
  if (jaPago) return { erro: "Você já pagou um Pix anterior com este simulado. Ele foi liberado: veja em Meus simulados." };
  if (aberto?.mp_pagamento_id && aberto.pix_copia_e_cola) {
    const pg = await buscarPagamento(aberto.mp_pagamento_id);
    await marcarPixGerado();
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
    .insert({
      ...item.campos,
      usuario_id: usuario.id,
      valor_centavos: item.valorCentavos,
      status: "pendente",
      pix_expira_em: expiraEm.toISOString(),
      rastreio: await rastreioDaCompra(),
    })
    .select("id")
    .single();
  if (error || !pedido) return falha(usuario, "Não foi possível criar o pedido. Tente de novo.", error ?? "sem pedido");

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
    if (!dados?.qr_code) return falha(usuario, "O Mercado Pago não devolveu o Pix. Tente de novo.", pg.status ?? "sem qr_code");
    await marcarPixGerado();
    return { pedido: pedido.id, copiaECola: dados.qr_code, qrBase64: dados.qr_code_base64 ?? null, expiraEm: expiraEm.toISOString() };
  } catch (e) {
    console.error("gerarPix", e);
    await db.from("pedidos").update({ status: "cancelado", rastreio: null }).eq("id", pedido.id);
    const base = "Não foi possível gerar o Pix agora. Tente de novo em instantes.";
    // Só o admin vê o motivo que o Mercado Pago devolveu (para configurar a conta).
    const motivo = e instanceof Error ? e.message.slice(0, 300) : String(e);
    return { erro: usuario.papel === "admin" ? `${base} (admin: ${motivo})` : base };
  }
}

/** Pix de um simulado avulso. */
export async function gerarPix(simuladoId: string, soAberto = false): Promise<Pix | null> {
  const usuario = await exigirUsuario(`/comprar?simulado=${simuladoId}`);
  const db = criarClienteAdmin();
  if (!db) return { erro: "O pagamento ainda não está configurado." };
  const { data: sim } = await db
    .from("simulados")
    .select("id, titulo, gratis, publicado, preco_centavos")
    .eq("id", simuladoId)
    .maybeSingle();
  if (!sim || !sim.publicado || sim.gratis) return falha(usuario, "Este simulado não está à venda.", `simulado ${simuladoId}: ${sim ? (sim.gratis ? "grátis" : "não publicado") : "não achado"}`);
  return pixDoItem(usuario, {
    campos: { simulado_id: sim.id },
    filtro: { simulado_id: sim.id },
    simulados: [sim.id],
    valorCentavos: sim.preco_centavos,
    descricao: `Totem Simulados · ${sim.titulo}`,
  }, soAberto);
}

/** Pix de um pacote. Simulados e valor vêm de cotarPacote (servidor), na hora do pedido; o pedido grava a lista. */
export async function gerarPixPacote(cargoId: string, fase: FaseEdital, soAberto = false): Promise<Pix | null> {
  const usuario = await exigirUsuario(`/comprar?pacote=${cargoId}&fase=${fase}`);
  const cotacao = await cotarPacote(usuario.id, cargoId, fase);
  if (!cotacao) return soAberto ? null : falha(usuario, "Este pacote não está à venda para a sua conta (ou você já tem os simulados dele).", `cotarPacote nulo: ${cargoId} ${fase}`);
  const ids = cotacao.pacote.simulados.map((s) => s.id);
  return pixDoItem(usuario, {
    campos: { tipo: "pacote", cargo_id: cargoId, fase, simulados_pacote: ids },
    // Só reaproveita o Pix aberto se for a mesma lista de simulados.
    filtro: { tipo: "pacote", cargo_id: cargoId, fase, simulados_pacote: `{${ids.join(",")}}` },
    simulados: ids,
    valorCentavos: cotacao.precoCentavos,
    descricao: `Totem Simulados · Pacote ${fase === "pre-edital" ? "pré" : "pós"}-edital (${cotacao.pacote.simulados.length} simulados)`,
  }, soAberto);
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
