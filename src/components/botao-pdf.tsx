"use client";

import { useState } from "react";
import { Botao } from "@/components/ui";
import { IconeBaixar } from "@/components/icones";

/**
 * Baixa o caderno em PDF sem sair da página. Enquanto o arquivo é gerado, o botão fica
 * desativado com a animação de carregamento; se falhar, volta a funcionar e mostra o erro.
 */
export function BotaoPdf({ href }: { href: string }) {
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState<string>();

  async function baixar() {
    setErro(undefined);
    setBaixando(true);
    try {
      const r = await fetch(href, { credentials: "same-origin" });
      if (!r.ok || !r.headers.get("content-type")?.includes("application/pdf")) throw new Error();
      const blob = await r.blob();
      const nome = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? "simulado.pdf";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setErro("Não conseguimos gerar o PDF. Tente de novo em instantes.");
    } finally {
      setBaixando(false);
    }
  }

  return (
    <span className="relative inline-flex">
      <Botao tamanho="sm" icone={<IconeBaixar />} carregando={baixando} onClick={baixar} title="Baixar PDF">
        PDF
      </Botao>
      {erro && (
        <span role="alert" className="absolute top-full right-0 z-10 mt-1 w-56 rounded-lg border border-danger bg-surface px-3 py-2 text-xs text-danger">
          {erro}
        </span>
      )}
    </span>
  );
}
