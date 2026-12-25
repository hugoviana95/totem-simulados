import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Rotas que exigem login. */
const PROTEGIDAS = ["/painel", "/comprar", "/simulados", "/admin", "/conta", "/caderno"];
/** Exceções abertas a todos: o catálogo (/simulados) é público; a prova e o resultado (/simulados/...) não. */
const PUBLICAS = ["/simulados"];

/**
 * Renova a sessão do Supabase a cada requisição (grava os cookies novos)
 * e manda para /entrar quem tenta abrir uma área logada sem sessão.
 * A checagem de administrador fica na própria página /admin.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesParaGravar, headers) {
        cookiesParaGravar.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesParaGravar.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Não coloque código entre a criação do cliente e getClaims().
  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims?.sub);

  const { pathname, search } = request.nextUrl;
  const protegida =
    !PUBLICAS.includes(pathname) && PROTEGIDAS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (protegida && !logado) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.search = `?proximo=${encodeURIComponent(pathname + search)}`;
    const redirecionar = NextResponse.redirect(destino);
    response.cookies.getAll().forEach((c) => redirecionar.cookies.set(c));
    return redirecionar;
  }

  // Quem já entrou não precisa da página inicial (guia de escolha do concurso) nem do login: vai ao painel.
  // Visitante e Google continuam vendo a página inicial; os parâmetros (UTM) seguem junto para o painel.
  if ((pathname === "/entrar" || pathname === "/") && logado) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/painel";
    if (pathname === "/entrar") destino.search = "";
    const redirecionar = NextResponse.redirect(destino);
    response.cookies.getAll().forEach((c) => redirecionar.cookies.set(c));
    return redirecionar;
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|json|pdf)$).*)"],
};
