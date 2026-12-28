"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COOKIE_CONSENTIMENTO, COOKIE_EVENTO, rastrear, registrarCadastro } from "@/lib/pixel";

function lerCookie(nome: string) {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${nome}=`))
    ?.split("=")[1];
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
      // "cadastro:<id da conta>" (ou só "cadastro", de versões antigas): o id vira o event_id da Meta.
      const [tipo, usuarioId] = decodeURIComponent(evento).split(":");
      if (tipo === "cadastro") registrarCadastro(usuarioId || undefined);
    }
  }, [pathname]);

  function escolher(valor: "sim") {
    document.cookie = `${COOKIE_CONSENTIMENTO}=${valor}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setEscolha(valor);
  }

  return (
    <>
      {escolha === undefined && (
        <>
          {/* Espaço no fim da página do tamanho da barra, para ela não cobrir o último conteúdo (celular). */}
          <div aria-hidden="true" className="h-14 flex-none sm:hidden" />
          <div
            role="dialog"
            aria-label="Aviso de cookies"
            className="fixed inset-x-0 bottom-0 z-50 flex flex-row items-center gap-3 border-t border-line bg-surface px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-sm sm:inset-x-3 sm:bottom-3 sm:mx-auto sm:max-w-[640px] sm:rounded-xl sm:border sm:py-2.5 sm:shadow-lg"
          >
            <p className="flex-1 text-muted">
              Usamos cookies.{" "}
              <Link href="/privacidade" className="underline hover:text-fg">
                Saiba mais
              </Link>
            </p>
            <button
              onClick={() => escolher("sim")}
              className="flex-none rounded-lg border border-botao-borda bg-botao px-4 py-1.5 font-medium hover:bg-botao-hover"
            >
              Ok
            </button>
          </div>
        </>
      )}
    </>
  );
}
