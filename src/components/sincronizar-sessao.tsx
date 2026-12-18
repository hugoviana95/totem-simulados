"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Rotas que exigem login (as mesmas de src/proxy.ts). */
const PROTEGIDAS = ["/painel", "/comprar", "/simulados", "/admin"];

/**
 * Quem está logado segundo o cookie do Supabase (sb-<projeto>-auth-token, às vezes em partes .0, .1...).
 * Devolve o id do usuário, "" se não há sessão, ou "logado" se não der para ler o id.
 */
function usuarioNoCookie(): string {
  const partes = new Map<string, string>();
  for (const par of document.cookie.split("; ")) {
    const i = par.indexOf("=");
    const nome = par.slice(0, i);
    const m = /^sb-.+-auth-token(?:\.(\d+))?$/.exec(nome);
    if (m) partes.set(m[1] ?? "", decodeURIComponent(par.slice(i + 1)));
  }
  if (partes.size === 0) return "";
  const valor = partes.has("")
    ? partes.get("")!
    : [...partes.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([, v]) => v).join("");
  if (!valor) return "";
  try {
    const json = valor.startsWith("base64-")
      ? atob(valor.slice(7).replace(/-/g, "+").replace(/_/g, "/"))
      : valor;
    const id = JSON.parse(json)?.user?.id;
    return typeof id === "string" && id ? id : "logado";
  } catch {
    return "logado";
  }
}

/**
 * Mantém as abas do mesmo navegador em sincronia com o login.
 * A sessão fica num cookie compartilhado por todas as abas, mas cada aba só mostra o que o servidor
 * desenhou quando ela abriu. Ao voltar para a aba, se quem está logado mudou (entrou, saiu ou trocou
 * de conta em outra aba), a página se atualiza.
 */
export function SincronizarSessao() {
  const router = useRouter();
  const ultimo = useRef<string | null>(null);

  useEffect(() => {
    ultimo.current = usuarioNoCookie();

    function conferir() {
      if (document.visibilityState !== "visible") return;
      const agora = usuarioNoCookie();
      if (agora === ultimo.current) return;
      ultimo.current = agora;

      const caminho = window.location.pathname;
      if (agora && caminho === "/entrar") {
        const proximo = new URLSearchParams(window.location.search).get("proximo");
        const seguro = proximo && proximo.startsWith("/") && !proximo.startsWith("//") && !proximo.startsWith("/\\");
        router.replace(seguro ? proximo : "/painel");
        return;
      }
      const protegida = PROTEGIDAS.some((p) => caminho === p || caminho.startsWith(`${p}/`));
      if (!agora && protegida) {
        router.replace(`/entrar?proximo=${encodeURIComponent(caminho + window.location.search)}`);
        return;
      }
      router.refresh();
    }

    document.addEventListener("visibilitychange", conferir);
    window.addEventListener("focus", conferir);
    return () => {
      document.removeEventListener("visibilitychange", conferir);
      window.removeEventListener("focus", conferir);
    };
  }, [router]);

  return null;
}
