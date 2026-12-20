import Link from "next/link";
import { BotaoLink, Cartao, Etiqueta, EtiquetaFase, NotaEstrelas } from "@/components/ui";
import type { EstadoSimulado, ItemBusca } from "@/lib/busca-simulados";

const ACAO: Record<EstadoSimulado, { meta: (nota?: number, preco?: number) => string; acao: string; primario: boolean; resultado?: boolean }> = {
  feito: { meta: (n) => (n != null ? `${n}% de acertos` : "feito"), acao: "Ver resultado", primario: false, resultado: true },
  liberado: { meta: () => "liberado", acao: "Começar", primario: true },
  gratis: { meta: () => "grátis", acao: "Começar", primario: true },
  pago: { meta: (_n, preco) => (preco != null ? preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "pago"), acao: "Comprar", primario: false },
};

/** Segundo passo da tela de simulados: os simulados disponíveis para a vaga escolhida. */
export function SimuladosDaVaga({ vaga }: { vaga: ItemBusca }) {
  return (
    <div className="flex flex-col gap-6">
      <Cartao className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="flex flex-col gap-1">
          <span className="text-xs tracking-[0.06em] text-muted uppercase">{[vaga.banca, vaga.uf].filter(Boolean).join(" · ")}</span>
          <h2 className="text-lg font-semibold">
            {vaga.orgao} · {vaga.cargo}
          </h2>
          <span className="text-sm text-muted">Prova: {vaga.dataProva}</span>
        </div>
        <div className="flex flex-col items-end gap-2">
          {vaga.situacao === "aberto" ? (
            <Etiqueta tom="ok">EDITAL ABERTO</Etiqueta>
          ) : vaga.situacao === "previsto" ? (
            <Etiqueta tom="warn">PREVISTO</Etiqueta>
          ) : null}
          <Link
            href={vaga.orgaoId ? `/simulados?orgao=${vaga.orgaoId}` : "/simulados"}
            className="text-sm font-medium text-accent-text hover:underline"
          >
            Ver outras vagas
          </Link>
        </div>
      </Cartao>

      <section className="flex flex-col gap-3" aria-labelledby="disponiveis">
        <h2 id="disponiveis" className="text-xl font-semibold">
          Simulados disponíveis
        </h2>
        <ListaSimulados simulados={vaga.simulados} />
      </section>
    </div>
  );
}

/** Lista de simulados de uma vaga, com Começar / Comprar / Ver resultado. */
export function ListaSimulados({ simulados }: { simulados: ItemBusca["simulados"] }) {
  return simulados.length > 0 ? (
    <Cartao>
      <ul>
        {simulados.map((s, i) => {
          const a = ACAO[s.estado];
          return (
            <li key={s.id} className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-accent-soft ${i > 0 ? "border-t border-line" : ""}`}>
              <span className="flex flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-medium">{s.titulo}</span>
                  <EtiquetaFase fase={s.fase} />
                  <NotaEstrelas avaliacao={s.avaliacao} />
                </span>
                <span className="text-[13px] text-muted tabular-nums">{a.meta(s.nota, s.preco)}</span>
              </span>
              <BotaoLink
                tamanho="sm"
                href={a.resultado ? `/simulados/${s.id}/resultado` : s.estado === "pago" ? `/comprar?simulado=${s.id}` : `/simulados/${s.id}`}
                variante={a.primario ? "primario" : "secundario"}
                className="flex-none whitespace-nowrap"
              >
                {a.acao}
              </BotaoLink>
            </li>
          );
        })}
      </ul>
    </Cartao>
  ) : (
    <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
      Ainda não há simulado para esta vaga. Estamos preparando e ele aparece aqui assim que sair.
    </p>
  );
}
