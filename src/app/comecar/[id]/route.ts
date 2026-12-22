import { NextResponse, type NextRequest } from "next/server";
import { getUsuario } from "@/lib/auth";
import { catalogo } from "@/lib/catalogo";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Quem escolheu o concurso na /prova e clicou em "Fazer o teste grátis" volta aqui depois do cadastro ou login:
 * grava o concurso na conta (RPC confere o usuário) e vai direto para o teste grátis, sem passar pela /comecar.
 */
export async function GET(req: NextRequest, { params }: RouteContext<"/comecar/[id]">) {
  const { id } = await params;
  const url = req.nextUrl.clone();
  url.search = "";
  if (!(await getUsuario())) {
    url.pathname = "/entrar";
    url.search = `?cadastro=1&proximo=${encodeURIComponent(`/comecar/${id}`)}`;
    return NextResponse.redirect(url);
  }
  const { editais, exemplo } = await catalogo();
  if (editais.some((e) => e.id === id)) {
    const supabase = await criarClienteServidor();
    await supabase.rpc("definir_cargo_alvo", { p_cargo: id });
  }
  url.pathname = exemplo ? `/simulados/${exemplo.id}` : "/painel";
  return NextResponse.redirect(url);
}
