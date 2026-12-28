import { after } from "next/server";
import { limparRastreios } from "@/lib/meta-capi";
import { confirmarPagamento, mercadoPagoConfigurado } from "@/lib/mercadopago";

/**
 * Webhook do Mercado Pago. O aviso só traz o id do pagamento; o status é sempre
 * conferido na API do Mercado Pago com o nosso token, então um aviso falso não libera nada.
 */
export async function POST(req: Request) {
  if (!mercadoPagoConfigurado()) return Response.json({ erro: "sem_token" }, { status: 500 });
  const url = new URL(req.url);
  let corpo: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    corpo = await req.json();
  } catch {}
  const tipo = corpo.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const id = corpo.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id");
  if (tipo !== "payment" || !id) return Response.json({ resultado: "ignorado" });
  after(limparRastreios);
  try {
    return Response.json({ resultado: await confirmarPagamento(id) });
  } catch (e) {
    console.error("mercadopago webhook", e);
    return Response.json({ erro: "falha" }, { status: 500 }); // o Mercado Pago tenta de novo
  }
}

/** Diagnóstico: diz só se o token está configurado neste deploy (nunca o valor). */
export function GET() {
  return Response.json({ configurado: mercadoPagoConfigurado() });
}
