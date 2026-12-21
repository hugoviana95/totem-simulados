"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useState } from "react";
import { COOKIE_CONSENTIMENTO, COOKIE_EVENTO, PIXEL_ID, rastrear } from "@/lib/pixel";

function lerCookie(nome: string) {
  return document.cookie.split("; ").find((c) => c.startsWith(`${nome}=`))?.split("=")[1];
}

/**
 * Aviso de cookies + Pixel da Meta. O pixel só carrega depois que a pessoa aceita (LGPD).
 * Dispara PageView a cada troca de página e os eventos que o servidor deixa no cookie totem_evento.
 */
export function MetaPixel() {
  const pathname = usePathname();
  const [escolha, setEscolha] = useState<string | undefined | null>(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    // Lê o cookie só no navegador; null = ainda não lido (não mostra o aviso no servidor).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEscolha(lerCookie(COOKIE_CONSENTIMENTO));
  }, []);

  useEffect(() => {
    if (!pronto) return;
    rastrear("PageView");
    const evento = lerCookie(COOKIE_EVENTO);
    if (evento) {
      document.cookie = `${COOKIE_EVENTO}=; path=/; max-age=0`;
      if (evento === "cadastro") rastrear("CompleteRegistration");
    }
  }, [pronto, pathname]);

  function escolher(valor: "sim" | "nao") {
    document.cookie = `${COOKIE_CONSENTIMENTO}=${valor}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setEscolha(valor);
  }

  return (
    <>
      {escolha === "sim" && (
        <Script id="meta-pixel" strategy="afterInteractive" onReady={() => setPronto(true)}>
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');`}
        </Script>
      )}
      {escolha === undefined && (
        <div
          role="dialog"
          aria-label="Aviso de cookies"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-[640px] flex-col gap-3 rounded-xl border border-line bg-surface p-4 text-sm shadow-lg sm:flex-row sm:items-center"
        >
          <p className="flex-1 text-muted">
            Usamos cookies para medir nossos anúncios.{" "}
            <Link href="/privacidade" className="underline hover:text-fg">Saiba mais</Link>
          </p>
          <div className="flex gap-2">
            <button onClick={() => escolher("nao")} className="rounded-lg px-3 py-1.5 text-muted hover:bg-line hover:text-fg">
              Recusar
            </button>
            <button onClick={() => escolher("sim")} className="rounded-lg px-3 py-1.5 font-medium hover:bg-line">
              Aceitar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
