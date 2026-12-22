"use client";

import { useEffect, useRef, useState } from "react";
import { Girando } from "@/components/carregando";
import { entrarComTokenGoogle } from "./acoes";

// ID público do cliente OAuth "Web" do Google Cloud (não é segredo).
const CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "959825545815-7i2cdv355nae6vddmpq2c69rv7j145jp.apps.googleusercontent.com";

type Google = {
  accounts: {
    id: {
      initialize(opcoes: Record<string, unknown>): void;
      renderButton(el: HTMLElement, opcoes: Record<string, unknown>): void;
    };
  };
};

async function sha256(texto: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

function carregarScript(): Promise<Google> {
  const w = window as unknown as { google?: Google };
  if (w.google?.accounts?.id) return Promise.resolve(w.google);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (w.google ? resolve(w.google) : reject());
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

/** Botão oficial do Google. Sem client id configurado (ou se o script falhar), mostra `alternativa`. */
export function BotaoGoogle({
  proximo,
  cadastro,
  alternativa,
}: {
  proximo: string;
  cadastro: boolean;
  alternativa: React.ReactNode;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [falhou, setFalhou] = useState(!CLIENT_ID);
  const [erro, setErro] = useState<string>();
  const [entrando, setEntrando] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let ativo = true;
    (async () => {
      try {
        const google = await carregarScript();
        const nonce = crypto.randomUUID();
        const hash = await sha256(nonce);
        if (!ativo || !caixa.current) return;
        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          nonce: hash,
          use_fedcm_for_prompt: true,
          callback: async ({ credential }: { credential: string }) => {
            setErro(undefined);
            setEntrando(true);
            const r = await entrarComTokenGoogle(credential, nonce, proximo);
            if (r?.erro) {
              setErro(r.erro);
              setEntrando(false);
            }
          },
        });
        const tema = document.documentElement.getAttribute("data-theme") === "light" ? "outline" : "filled_black";
        google.accounts.id.renderButton(caixa.current, {
          theme: tema,
          size: "large",
          shape: "rectangular",
          text: cadastro ? "signup_with" : "signin_with",
          locale: "pt-BR",
          width: caixa.current.offsetWidth || 360,
        });
      } catch {
        if (ativo) setFalhou(true);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [proximo, cadastro]);

  if (falhou) return <>{alternativa}</>;
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <div ref={caixa} aria-hidden={entrando || undefined} className={`flex min-h-[44px] w-full justify-center ${entrando ? "pointer-events-none opacity-30" : ""}`} />
        {entrando && (
          <p role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-sm font-medium">
            <Girando /> Entrando com o Google…
          </p>
        )}
      </div>
      {erro && <p className="text-sm text-danger">{erro}</p>}
    </div>
  );
}
