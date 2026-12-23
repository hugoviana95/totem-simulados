"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type EstadoPedido = { ok?: boolean; erro?: string };

/** Pedido de inclusão de concurso (sem login). A RPC limita envios por origem (hash do IP, nunca o IP). */
export async function pedirInclusao(_: EstadoPedido, form: FormData): Promise<EstadoPedido> {
  if (String(form.get("site") ?? "")) return { ok: true }; // campo escondido preenchido: robô
  const orgao = String(form.get("orgao") ?? "").trim();
  if (orgao.length < 2) return { erro: "Informe o órgão ou concurso." };
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "desconhecido";
  const origem = createHash("sha256").update(`totem-pedido:${ip}`).digest("hex");
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("pedir_inclusao", {
    p_orgao: orgao.slice(0, 120),
    p_cargo: String(form.get("cargo") ?? "").slice(0, 120),
    p_uf: String(form.get("uf") ?? "").slice(0, 40),
    p_origem: origem,
  });
  if (error) return { erro: error.message.includes("Muitos") ? "Muitos pedidos seguidos. Tente de novo mais tarde." : "Não conseguimos enviar agora. Tente de novo." };
  return { ok: true };
}
