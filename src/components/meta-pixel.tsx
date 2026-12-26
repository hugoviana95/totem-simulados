"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COOKIE_CONSENTIMENTO, COOKIE_EVENTO, rastrear, registrarCadastro } from "@/lib/pixel";

function lerCookie(nome: string) {
  return document.cookie.split("; ").find((c) => c.startsWith(`${nome}=`))?.split("=")[1];
}

/**
 * Aviso de cookies (só informativo, com Ok; decisão do Hugo em 21/12) + Pixel da Meta, que carrega em toda visita.
 * Dispara PageView a cada troca de página e os eventos que o servidor deixa no cookie totem_evento.
 */
export function MetaPixel() {
  const pathname = usePathname();
  const [escolha, setEscolha] = useState<string | undefined | null>(null);
  // O 1º PageView sai do código no <head>; aqui só as trocas de página seguintes.
  const primeira = useRef(true);

  useEffect(() => {
    // Lê o cookie só no navegador; null = ainda não lido (não mostra o aviso no servidor).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEscolha(lerCookie(COOKIE_CONSENTIMENTO));
  }, []);

  useEffect(() => {
    if (primeira.current) primeira.current = false;
    else rastrear("PageView");
    const evento = lerCookie(COOKIE_EVENTO);
    if (evento) {
      document.cookie = `${COOKIE_EVENTO}=; path=/; max-age=0`;
      if (evento === "cadastro") registrarCadastro();
    }
  }, [pathname]);

  function escolher(valor: "sim") {
    document.cookie = `${COOKIE_CONSENTIMENTO}=${valor}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setEscolha(valor);
  }

  return (
    <>
      {escolha === undefined && (
        <div
          role="dialog"
          aria-label="Aviso de cookies"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-[640px] flex-col gap-3 rounded-xl border border-line bg-surface p-4 text-sm shadow-lg sm:flex-row sm:items-center"
        >
          <p className="flex-1 text-muted">
            Usamos cookies para melhorar sua experiência e medir nossos anúncios.{" "}
            <Link href="/privacidade" className="underline hover:text-fg">Saiba mais</Link>
          </p>
          <button onClick={() => escolher("sim")} className="self-end rounded-lg border border-botao-borda bg-botao px-4 py-1.5 font-medium hover:bg-botao-hover sm:self-auto">
            Ok
          </button>
        </div>
      )}
    </>
  );
}
