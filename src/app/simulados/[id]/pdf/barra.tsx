"use client";

import { useEffect } from "react";
import { Botao, BotaoLink } from "@/components/ui";

/** Barra que só aparece na tela: abre a janela de impressão (lá dá para escolher "Salvar como PDF"). */
export function BarraImpressao({ simuladoId }: { simuladoId: string }) {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 print:hidden">
      <p className="max-w-[60ch] text-sm text-muted">
        Na janela que abrir, escolha <strong className="text-fg">Salvar como PDF</strong> para baixar, ou a sua impressora.
      </p>
      <div className="flex gap-2">
        <BotaoLink href={`/simulados/${simuladoId}`} tamanho="sm">
          Voltar
        </BotaoLink>
        <Botao tamanho="sm" onClick={() => window.print()}>
          Baixar PDF
        </Botao>
      </div>
    </div>
  );
}
