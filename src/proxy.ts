import { createServerClient } from "@supabase/ssr";
import { after, NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { COOKIE_PIX, COOKIE_PIX_CONFERIDO, conferirPixPendentes } from "@/lib/mercadopago";

/** Cookie que segura o registro do dia de uso: grava no máximo uma vez a cada 15 min por navegador. */
const COOKIE_USO = "totem_uso";

/** Rotas que exigem login. */
const PROTEGIDAS = ["/painel", "/comprar", "/simulados", "/admin", "/conta", "/caderno"];
/** Exceções abertas a todos: o catálogo (/simulados) é público; a prova e o resultado (/simulados/...) não. */
const PUBLICAS = ["/simulados"];

/**
 * Renova a sessão do Supabase a cada requisição (grava os cookies novos)
 * e manda para /entrar quem tenta abrir uma área logada sem sessão.
 * A checagem de administrador fica na própria página /admin.
 */
export async function proxy(request: NextRequest, event: NextFetchEvent) {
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

  // Dia de uso (tabela dias_uso): gravado depois da resposta, sem atrasar a página; se falhar, só não conta.
  const marcarUso = (res: NextResponse) => {
    conferirPix(res);
    if (!logado || request.cookies.has(COOKIE_USO) || request.method !== "GET") return res;
    event.waitUntil(
      Promise.resolve(supabase.rpc("registrar_dia_uso")).then(
        ({ error }) => error && console.error("dias_uso", error.message),
        (e) => console.error("dias_uso", e),
      ),
    );
    res.cookies.set(COOKIE_USO, "1", { maxAge: 15 * 60, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
    return res;
  };

  // Quem gerou um Pix nas últimas 24 h: confere os pendentes no Mercado Pago depois da resposta (1x por minuto),
  // para liberar mesmo se o aviso do Mercado Pago falhou e o aluno fechou a tela do Pix.
  function conferirPix(res: NextResponse) {
    const sub = data?.claims?.sub;
    if (!sub || request.method !== "GET" || !request.cookies.has(COOKIE_PIX) || request.cookies.has(COOKIE_PIX_CONFERIDO)) return;
    after(() => conferirPixPendentes(sub));
    res.cookies.set(COOKIE_PIX_CONFERIDO, "1", { maxAge: 60, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  }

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
    if (pathname === "/entrar") {
      // Logado que toca em um botão que passa pelo login (ex.: "Fazer o Simulado 1 grátis" → /comecar/<cargo>)
      // segue para onde ia; antes caía no painel e o concurso não trocava. Só caminhos do próprio site.
      const proximo = request.nextUrl.searchParams.get("proximo");
      destino.search = "";
      if (proximo && proximo.startsWith("/") && !proximo.startsWith("//") && !proximo.startsWith("/\\")) {
        const alvo = new URL(proximo, request.nextUrl.origin);
        if (alvo.origin === request.nextUrl.origin) {
          destino.pathname = alvo.pathname;
          destino.search = alvo.search;
        }
      }
    }
    const redirecionar = NextResponse.redirect(destino);
    response.cookies.getAll().forEach((c) => redirecionar.cookies.set(c));
    return marcarUso(redirecionar);
  }

  return marcarUso(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|json|pdf)$).*)"],
};
