"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Botao, Cartao } from "@/components/ui";
import { rastrear } from "@/lib/pixel";
import { gerarPix, situacaoPedido, type Pix } from "./acoes";

export type SimuladoAVenda = { id: string; nome: string; detalhe: string; preco: number };

function formatarPreco(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Resumo da compra e Pix do Mercado Pago (QR Code e copia e cola). Libera sozinho quando o pagamento cai. */
export function Checkout({ simulado, disponivel }: { simulado: SimuladoAVenda; disponivel: boolean }) {
  const router = useRouter();
  const [pix, setPix] = useState<Pix | null>(null);
  const [gerando, iniciar] = useTransition();
  const [copiado, setCopiado] = useState(false);
  const [pago, setPago] = useState(false);
  const [agora, setAgora] = useState(() => Date.now());
  const ativo = pix && !("erro" in pix) ? pix : null;

  useEffect(() => {
    if (!ativo || pago) return;
    const relogio = setInterval(() => setAgora(Date.now()), 1000);
    const consulta = setInterval(async () => {
      if ((await situacaoPedido(ativo.pedido)) === "pago") {
        setPago(true);
        rastrear("Purchase", { value: simulado.preco, currency: "BRL", content_ids: [simulado.id], content_type: "product" });
        setTimeout(() => router.push(`/simulados/${simulado.id}`), 1500);
      }
    }, 5000);
    return () => {
      clearInterval(relogio);
      clearInterval(consulta);
    };
  }, [ativo, pago, router, simulado.id, simulado.preco]);

  async function copiar() {
    if (!ativo) return;
    try {
      await navigator.clipboard.writeText(ativo.copiaECola);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {}
  }

  const restante = ativo ? Math.max(0, Math.floor((new Date(ativo.expiraEm).getTime() - agora) / 1000)) : 0;
  const mm = String(Math.floor(restante / 60)).padStart(2, "0");
  const ss = String(restante % 60).padStart(2, "0");

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-3">
        <h2 className="text-base font-semibold">Simulado</h2>
        <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-5">
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-medium">{simulado.nome}</span>
            <span className="text-sm text-muted">{simulado.detalhe}</span>
          </span>
          <span className="text-xl font-semibold tabular-nums">{formatarPreco(simulado.preco)}</span>
        </div>
      </div>

      <Cartao className="flex min-w-0 flex-[1_1_340px] flex-col gap-5 p-6">
        {pago ? (
          <>
            <h2 className="text-base font-semibold text-ok">Pagamento confirmado</h2>
            <p className="text-sm text-muted">O simulado já está na sua conta. Abrindo…</p>
          </>
        ) : ativo ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Pague com Pix</h2>
              <span className="text-sm text-warn tabular-nums" aria-live="off">
                {restante > 0 ? `expira em ${mm}:${ss}` : "expirado"}
              </span>
            </div>
            {ativo.qrBase64 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`data:image/png;base64,${ativo.qrBase64}`}
                alt="QR Code do Pix"
                className="mx-auto aspect-square w-full max-w-[220px] rounded-lg bg-white p-2"
              />
            )}
            <div className="flex flex-col gap-2">
              <span className="text-sm text-muted">Pix copia e cola</span>
              <code className="max-h-24 overflow-auto rounded-lg border border-line bg-bg p-3 text-xs break-all">{ativo.copiaECola}</code>
              <Botao variante="secundario" onClick={copiar}>
                {copiado ? "Copiado!" : "Copiar código"}
              </Botao>
            </div>
            <p className="text-xs text-muted">
              Assim que o pagamento cair, o simulado é liberado e esta página abre a prova. Pode levar alguns segundos.
            </p>
            {restante === 0 && (
              <Botao onClick={() => iniciar(async () => setPix(await gerarPix(simulado.id)))} carregando={gerando}>
                Gerar novo Pix
              </Botao>
            )}
          </>
        ) : (
          <>
            <h2 className="text-base font-semibold">Resumo</h2>
            <div className="flex justify-between border-t border-line pt-4 text-xl font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatarPreco(simulado.preco)}</span>
            </div>
            {disponivel ? (
              <Botao tamanho="lg" carregando={gerando} onClick={() => iniciar(async () => setPix(await gerarPix(simulado.id)))}>
                {gerando ? "Gerando Pix…" : "Pagar com Pix"}
              </Botao>
            ) : (
              <p className="text-sm text-muted">A venda deste simulado abre em breve.</p>
            )}
            {pix && "erro" in pix && <p role="alert" className="text-sm text-danger">{pix.erro}</p>}
          </>
        )}
      </Cartao>
    </div>
  );
}
