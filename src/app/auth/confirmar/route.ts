import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_EVENTO, eventoCadastro } from "@/lib/pixel";
import { COOKIE_ORIGEM } from "@/lib/origem";
import { registrarOrigem } from "@/lib/origem-servidor";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Destino dos links enviados por e-mail (confirmar conta, criar senha nova).
 * Troca o código do link por uma sessão e segue para `proximo`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type") as EmailOtpType | null;
  const p = searchParams.get("proximo") ?? "/painel";
  const proximo = p.startsWith("/") && !p.startsWith("//") ? p : "/painel";

  const supabase = await criarClienteServidor();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && tipo) {
    ok = !(await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash })).error;
  }

  if (!ok) return NextResponse.redirect(`${origin}/entrar?erro=link`);
  const resposta = NextResponse.redirect(`${origin}${proximo}`);
  // 1º login com Google (conta criada há poucos minutos): evento de cadastro no pixel.
  // Cadastro por e-mail já contou ao enviar o formulário (o link pode abrir em outro navegador).
  if (tipo !== "recovery") {
    const { data } = await supabase.auth.getUser();
    const criada = data.user?.created_at ? Date.parse(data.user.created_at) : 0;
    const nova = data.user && Date.now() - criada < 15 * 60 * 1000;
    // Origem: grava se o cadastro (e-mail ou Google) ainda não gravou; a gravação não sobrescreve.
    if (data.user && Date.now() - criada < 24 * 60 * 60 * 1000) await registrarOrigem(data.user.id, request.cookies.get(COOKIE_ORIGEM)?.value);
    if (data.user?.app_metadata?.provider === "email") return resposta;
    if (nova) resposta.cookies.set(COOKIE_EVENTO, eventoCadastro(data.user?.id), { path: "/", maxAge: 600 });
  }
  return resposta;
}
