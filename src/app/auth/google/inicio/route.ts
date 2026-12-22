import { NextResponse, type NextRequest } from "next/server";
import { aleatorio, COOKIE_GOOGLE, destinoSeguro, GOOGLE_CLIENT_ID, googleProprioConfigurado, sha256 } from "@/lib/google-oauth";

/** Começa o login do Google: guarda state, nonce e o verificador PKCE num cookie e manda para o Google. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  if (!googleProprioConfigurado) return NextResponse.redirect(`${origin}/entrar?erro=google`);
  const proximo = destinoSeguro(searchParams.get("proximo"));
  const state = aleatorio();
  const nonce = aleatorio();
  const verificador = aleatorio(48);

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${origin}/auth/google/retorno`,
    response_type: "code",
    scope: "openid email profile",
    state,
    // O Supabase confere o hash do nonce dentro do token; o nonce puro fica só no nosso cookie.
    nonce: await sha256(nonce, "hex"),
    code_challenge: await sha256(verificador, "base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const resposta = NextResponse.redirect(url.toString());
  resposta.cookies.set(COOKIE_GOOGLE, JSON.stringify({ state, nonce, verificador, proximo }), {
    httpOnly: true,
    secure: origin.startsWith("https"),
    sameSite: "lax",
    path: "/auth/google",
    maxAge: 600,
  });
  return resposta;
}
