"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Botao, Cartao } from "@/components/ui";
import { registrarCompra, registrarPixGerado } from "@/lib/pixel";
import type { FaseEdital } from "@/lib/dados";
import { gerarPix, gerarPixPacote, situacaoPedido, type Pix } from "./acoes";

/** O que está sendo comprado. chave vai para o Pixel; destino abre depois do pagamento. */
export type ItemAVenda = {
  chave: string;
  titulo: string;
  nome: string;
  detalhe: string;
  preco: number;
  destino: string;
  /** Detalhes do valor (ex.: soma dos avulsos e desconto), mostrados no resumo. */
  linhas?: { nome: string; valor: number }[];
  /** Lista do que vem junto (pacote). */
  inclui?: string[];
  aviso?: string;
};
export type Compra = { tipo: "simulado"; id: string } | { tipo: "pacote"; cargo: string; fase: FaseEdital };

function formatarPreco(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Resumo da compra e Pix do Mercado Pago (QR Code e copia e cola). Libera sozinho quando o pagamento cai. */
export function Checkout({ item, compra, disponivel }: { item: ItemAVenda; compra: Compra; disponivel: boolean }) {
  const gerar = (soAberto = false) =>
    compra.tipo === "pacote" ? gerarPixPacote(compra.cargo, compra.fase, soAberto) : gerarPix(compra.id, soAberto);
  const router = useRouter();
  const [pix, setPix] = useState<Pix | null>(null);
  const [gerando, iniciar] = useTransition();
  const [copiado, setCopiado] = useState(false);
  const [pago, setPago] = useState(false);
  const [agora, setAgora] = useState(() => Date.now());
  const ativo = pix && !("erro" in pix) ? pix : null;

  const novoPix = () =>
    iniciar(async () => setPix((await gerar()) ?? { erro: "Não foi possível gerar o Pix agora. Tente de novo em instantes." }));

  // Ao abrir a tela: se já existe um Pix pendente que ainda vale, mostra ele e começa a conferir o pagamento.
  const [procurando, setProcurando] = useState(disponivel);
  useEffect(() => {
    if (!disponivel) return;
    let ativoAqui = true;
    gerar(true)
      .then((aberto) => {
        if (ativoAqui && aberto && !("erro" in aberto)) setPix((atual) => atual ?? aberto);
      })
      .catch(() => {})
      .finally(() => ativoAqui && setProcurando(false));
    return () => {
      ativoAqui = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só ao abrir a tela
  }, []);

  // Pix gerado: avisa a Meta e o Analytics uma vez por pedido (o pedido reaproveitado não conta de novo).
  useEffect(() => {
    if (ativo) registrarPixGerado(ativo.pedido, { chave: item.chave, nome: item.nome }, item.preco);
  }, [ativo, item.chave, item.nome, item.preco]);

  useEffect(() => {
    if (!ativo || pago) return;
    const relogio = setInterval(() => setAgora(Date.now()), 1000);
    const consulta = setInterval(async () => {
      if ((await situacaoPedido(ativo.pedido)) === "pago") {
        setPago(true);
        registrarCompra(ativo.pedido, item.chave, item.preco);
        setTimeout(() => router.push(item.destino), 1500);
      }
    }, 5000);
    return () => {
      clearInterval(relogio);
      clearInterval(consulta);
    };
  }, [ativo, pago, router, item.chave, item.preco, item.destino]);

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
        <h2 className="text-base font-semibold">{item.titulo}</h2>
        <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center gap-4">
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="font-medium">{item.nome}</span>
              <span className="text-sm text-muted">{item.detalhe}</span>
            </span>
            <span className="text-xl font-semibold tabular-nums">{formatarPreco(item.preco)}</span>
          </div>
          {item.inclui && (
            <ul className="flex flex-col gap-1 border-t border-line pt-4 text-sm">
              {item.inclui.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          )}
        </div>
        {item.aviso && <p className="text-sm text-muted">{item.aviso}</p>}
      </div>

      <Cartao className="flex min-w-0 flex-[1_1_340px] flex-col gap-5 p-6">
        {pago ? (
          <>
            <h2 className="text-base font-semibold text-ok">Pagamento confirmado</h2>
            <p className="text-sm text-muted">{compra.tipo === "pacote" ? "Os simulados já estão na sua conta. Abrindo…" : "O simulado já está na sua conta. Abrindo…"}</p>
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
              Assim que o pagamento cair, {compra.tipo === "pacote" ? "os simulados são liberados e esta página abre a sua lista" : "o simulado é liberado e esta página abre a prova"}. Pode levar alguns segundos.
            </p>
            {restante === 0 && (
              <Botao onClick={novoPix} carregando={gerando}>
                Gerar novo Pix
              </Botao>
            )}
          </>
        ) : (
          <>
            <h2 className="text-base font-semibold">Resumo</h2>
            {item.linhas?.map((l) => (
              <div key={l.nome} className="flex justify-between text-sm text-muted">
                <span>{l.nome}</span>
                <span className="tabular-nums">{formatarPreco(l.valor)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-line pt-4 text-xl font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatarPreco(item.preco)}</span>
            </div>
            {disponivel ? (
              <Botao tamanho="lg" carregando={gerando || procurando} onClick={novoPix}>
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
