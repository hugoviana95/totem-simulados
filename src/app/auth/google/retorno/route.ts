import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_GOOGLE, destinoSeguro, GOOGLE_CLIENT_ID } from "@/lib/google-oauth";
import { COOKIE_EVENTO, eventoCadastro } from "@/lib/pixel";
import { COOKIE_ORIGEM } from "@/lib/origem";
import { registrarOrigem } from "@/lib/origem-servidor";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/** Volta do Google: confere o state, troca o código (com PKCE e a chave secreta) e abre a sessão no Supabase. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const falha = () => {
    const r = NextResponse.redirect(`${origin}/entrar?erro=google`);
    r.cookies.delete({ name: COOKIE_GOOGLE, path: "/auth/google" });
    return r;
  };

  let salvo: { state: string; nonce: string; verificador: string; proximo: string };
  try {
    salvo = JSON.parse(request.cookies.get(COOKIE_GOOGLE)?.value ?? "");
  } catch {
    return falha();
  }
  const code = searchParams.get("code");
  if (!code || !salvo?.state || searchParams.get("state") !== salvo.state) return falha();

  const troca = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: `${origin}/auth/google/retorno`,
      grant_type: "authorization_code",
      code_verifier: salvo.verificador,
    }),
  });
  const token = (await troca.json().catch(() => null)) as { id_token?: string } | null;
  if (!troca.ok || !token?.id_token) return falha();

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithIdToken({ provider: "google", token: token.id_token, nonce: salvo.nonce });
  if (error || !data.user) return falha();

  const resposta = NextResponse.redirect(`${origin}${destinoSeguro(salvo.proximo)}`);
  resposta.cookies.delete({ name: COOKIE_GOOGLE, path: "/auth/google" });
  const criada = data.user.created_at ? Date.parse(data.user.created_at) : 0;
  if (Date.now() - criada < 15 * 60 * 1000) {
    await registrarOrigem(data.user.id, request.cookies.get(COOKIE_ORIGEM)?.value);
    resposta.cookies.set(COOKIE_EVENTO, eventoCadastro(data.user.id), { path: "/", maxAge: 600 });
  }
  return resposta;
}
