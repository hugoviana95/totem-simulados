import Link from "next/link";
import { BotaoLink, Cartao, EtiquetaFase, NotaEstrelas } from "@/components/ui";
import type { EstadoSimulado, ItemBusca } from "@/lib/busca-simulados";
import { EM_DESENVOLVIMENTO } from "@/lib/dados";
import { CabecalhoCargo } from "@/components/cabecalho-cargo";
import { OfertaPacote } from "@/components/oferta-pacote";

const ACAO: Record<
  EstadoSimulado,
  {
    meta: (nota?: number, preco?: number) => string;
    acao: string;
    primario: boolean;
    resultado?: boolean;
  }
> = {
  feito: {
    meta: (n) => (n != null ? `${n}% de acertos` : "feito"),
    acao: "Ver resultado",
    primario: false,
    resultado: true,
  },
  liberado: { meta: () => "liberado", acao: "Começar", primario: true },
  gratis: { meta: () => "grátis", acao: "Começar", primario: true },
  pago: {
    meta: (_n, preco) =>
      preco != null
        ? preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
        : "pago",
    acao: "Comprar",
    primario: false,
  },
};

/** Segundo passo da tela de simulados: os simulados disponíveis para a vaga escolhida. */
export function SimuladosDaVaga({ vaga }: { vaga: ItemBusca }) {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoCargo
        cargo={vaga}
        titulo={`${vaga.orgao} · ${vaga.cargo}`}
        cargoId={vaga.id}
        simulados={vaga.simulados.length}
        extra={
          <Link
            href={
              vaga.orgaoId ? `/simulados?orgao=${vaga.orgaoId}` : "/simulados"
            }
            className="text-sm font-medium text-accent-text hover:underline"
          >
            Ver outras vagas
          </Link>
        }
      />

      {vaga.simulados.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="disponiveis">
          <h2 id="disponiveis" className="text-xl font-semibold">
            Simulados disponíveis
          </h2>
          <ListaSimulados simulados={vaga.simulados} />
        </section>
      )}
      {vaga.simulados.some((s) => s.estado === "pago") && <OfertaPacote semAvulso cargoId={vaga.id} />}
    </div>
  );
}

/** Lista de simulados de uma vaga, com Começar / Comprar / Ver resultado. */
export function ListaSimulados({
  simulados,
}: {
  simulados: ItemBusca["simulados"];
}) {
  return simulados.length > 0 ? (
    <Cartao>
      <ul>
        {simulados.map((s, i) => {
          const a = ACAO[s.estado];
          return (
            <li
              key={s.id}
              className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-accent-soft ${i > 0 ? "border-t border-line" : ""}`}
            >
              <span className="flex flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-medium">{s.titulo}</span>
                  <EtiquetaFase fase={s.fase} />
                  <NotaEstrelas avaliacao={s.avaliacao} />
                </span>
                <span className="text-sm text-muted tabular-nums">
                  {a.meta(s.nota, s.preco)}
                </span>
              </span>
              <BotaoLink
                tamanho="sm"
                href={
                  a.resultado
                    ? `/simulados/${s.id}/resultado`
                    : s.estado === "pago"
                      ? `/comprar?simulado=${s.id}`
                      : `/simulados/${s.id}`
                }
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
      {EM_DESENVOLVIMENTO}. Eles aparecem aqui assim que ficarem prontos.
    </p>
  );
}
