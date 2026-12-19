import { BotaoLink, Cartao } from "@/components/ui";

export type SimuladoAVenda = { id: string; nome: string; detalhe: string; preco: number };

function formatarPreco(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Resumo da compra e botão para o checkout da Hotmart (o e-mail da conta vai junto). */
export function Checkout({ simulado, link }: { simulado: SimuladoAVenda; link: string | null }) {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-3">
        <h2 className="text-base font-semibold">Simulado</h2>
        <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-5">
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-medium">{simulado.nome}</span>
            <span className="text-sm text-muted">{simulado.detalhe}</span>
          </span>
          <span className="text-lg font-semibold tabular-nums">{formatarPreco(simulado.preco)}</span>
        </div>
      </div>

      <Cartao className="flex min-w-0 flex-[1_1_340px] flex-col gap-5 p-6">
        <h2 className="text-base font-semibold">Resumo</h2>
        <div className="flex justify-between border-t border-line pt-4 text-lg font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatarPreco(simulado.preco)}</span>
        </div>
        {link ? (
          <>
            <BotaoLink href={link} tamanho="lg">
              Pagar com Pix ou cartão
            </BotaoLink>
            <p className="text-xs text-muted">
              O pagamento é feito na Hotmart. Use no pagamento o mesmo e-mail da sua conta: assim que for aprovado, o
              simulado aparece em Meus simulados.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">A venda deste simulado abre em breve.</p>
        )}
      </Cartao>
    </div>
  );
}
