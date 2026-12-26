"use client";

import { useEffect } from "react";
import { CAMPOS_URL, COOKIE_ORIGEM, lerOrigem, type Origem } from "@/lib/origem";

/**
 * Guarda num cookie (90 dias) de onde veio a 1ª visita: UTM, gclid, fbclid, página de entrada e site de origem.
 * Uma visita de anúncio substitui uma origem sem anúncio; uma origem de anúncio não é trocada por outra.
 * O servidor grava isso na conta quando ela é criada.
 */
export function GuardarOrigem() {
  useEffect(() => {
    const atual = lerOrigem(document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE_ORIGEM}=`))?.slice(COOKIE_ORIGEM.length + 1));
    const p = new URLSearchParams(location.search);
    const nova: Origem = {};
    for (const k of CAMPOS_URL) {
      const v = p.get(k);
      if (v) nova[k] = v.slice(0, 500);
    }
    const temCampanha = (o: Origem | null) => Boolean(o && CAMPOS_URL.some((k) => o[k]));
    if (atual && (temCampanha(atual) || !temCampanha(nova))) return;
    let ref = "";
    try {
      if (document.referrer && new URL(document.referrer).host !== location.host) ref = document.referrer.slice(0, 500);
    } catch {}
    const valor: Origem = { ...nova, pagina: location.pathname.slice(0, 300), ...(ref ? { ref } : {}), em: new Date().toISOString() };
    document.cookie = `${COOKIE_ORIGEM}=${encodeURIComponent(JSON.stringify(valor))}; path=/; max-age=${60 * 60 * 24 * 90}; samesite=lax`;
  }, []);
  return null;
}
