"use client";

import { useEffect, useState } from "react";
import { Botao, BotaoLink, Cartao } from "@/components/ui";


type Etapa = "escolher" | "pix" | "pago";

const PIX_EXEMPLO = "00020126580014br.gov.bcb.pix0136[CHAVE-DE-EXEMPLO]5204000053039865802BR5913TOTEM6009SAO PAULO";

export type SimuladoAVenda = { id: string; nome: string; detalhe: string; preco: number };

function formatarPreco(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function Checkout({ simulado }: { simulado: SimuladoAVenda }) {
  const [etapa, setEtapa] = useState<Etapa>("escolher");
  const [copiado, setCopiado] = useState(false);
  const [restante, setRestante] = useState(30 * 60);

  useEffect(() => {
    if (etapa !== "pix") return;
    const t = setInterval(() => setRestante((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [etapa]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(PIX_EXEMPLO);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {}
  }

  const mm = String(Math.floor(restante / 60)).padStart(2, "0");
  const ss = String(restante % 60).padStart(2, "0");

  return (
    <div className="flex flex-wrap items-start gap-6">
      {/* Simulado */}
      <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-3">
        <h2 className="text-base font-semibold">Simulado</h2>
        <div className="flex items-center gap-4 rounded-xl border border-accent bg-accent-soft p-5">
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-medium">{simulado.nome}</span>
            <span className="text-sm text-muted">{simulado.detalhe}</span>
          </span>
          <span className="text-lg font-semibold tabular-nums">{formatarPreco(simulado.preco)}</span>
        </div>
      </div>

      {/* Pagamento */}
      <Cartao className="flex min-w-0 flex-[1_1_340px] flex-col gap-5 p-6">
        {etapa === "escolher" && (
          <>
            <h2 className="text-base font-semibold">Resumo</h2>
            <div className="flex justify-between text-[15px]">
              <span className="text-muted">{simulado.nome}</span>
              <span className="font-semibold tabular-nums">{formatarPreco(simulado.preco)}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-4 text-lg font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatarPreco(simulado.preco)}</span>
            </div>
            <Botao tamanho="lg" onClick={() => setEtapa("pix")}>Gerar Pix</Botao>
            <p className="font-mono text-xs text-muted">Pagamento processado pelo Mercado Pago.</p>
          </>
        )}

        {etapa === "pix" && (
          <>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Pague com Pix</h2>
              <span className="font-mono text-sm text-warn" aria-live="off">expira em {mm}:{ss}</span>
            </div>
            <div
              role="img"
              aria-label="QR Code do Pix (exemplo)"
              className="mx-auto flex aspect-square w-full max-w-[220px] items-center justify-center rounded-lg border border-dashed border-line bg-bg p-4 text-center font-mono text-xs text-muted"
            >
              [QR Code gerado pelo Mercado Pago]
            </div>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Pix copia e cola
              <div className="flex gap-2">
                <input
                  readOnly
                  value={PIX_EXEMPLO}
                  className="min-w-0 flex-1 truncate rounded-lg border border-line bg-bg px-3 py-2.5 font-mono text-xs text-muted"
                />
                <Botao variante="secundario" onClick={copiar}>{copiado ? "Copiado" : "Copiar"}</Botao>
              </div>
            </label>
            <div className="flex items-center gap-2.5 rounded-lg bg-warn-soft px-3.5 py-3 text-sm text-warn" role="status">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-warn-fill motion-reduce:animate-none" />
              Aguardando pagamento de {formatarPreco(simulado.preco)}
            </div>
            {/* Só na prévia: simula a confirmação que virá pelo webhook. */}
            <Botao variante="fantasma" onClick={() => setEtapa("pago")} className="self-start px-0 text-xs underline">
              Simular pagamento confirmado (prévia)
            </Botao>
          </>
        )}

        {etapa === "pago" && (
          <>
            <div className="flex items-center gap-2.5 rounded-lg bg-ok-soft px-3.5 py-3 text-sm font-medium text-ok" role="status">
              Pagamento confirmado. O simulado já está na sua conta.
            </div>
            <BotaoLink href={`/simulados/${simulado.id}`} tamanho="lg">Começar o simulado</BotaoLink>
          </>
        )}
      </Cartao>
    </div>
  );
}
