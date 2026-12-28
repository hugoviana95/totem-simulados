import { BotaoLink } from "@/components/ui";
import { formatarPreco } from "@/lib/dados";
import type { Pacote, SimuladoDoPacote } from "@/lib/pacotes";

/**
 * As duas formas de comprar simulados do concurso, juntas (Hugo, 27/12): o pacote (todos os que faltam, com
 * desconto; Hugo, 28/12) e o avulso. Onde a lista
 * logo acima já vende cada simulado, vai sem o avulso (Hugo, 27/12) e o pacote ocupa a linha inteira.
 * precoCentavos pode ser o preço desta conta (já com o que ela tem descontado); o valor cobrado
 * é sempre recalculado no servidor, no /comprar.
 */
export function CartaoPacote({
  pacote,
  precoCentavos = pacote.precoCentavos,
  posComPreCentavos,
  titulo,
  avulso,
}: {
  pacote: Pacote;
  precoCentavos?: number;
  posComPreCentavos?: number;
  titulo?: string;
  /** Próximo simulado avulso à venda (o primeiro do pacote que o aluno ainda não tem). Sem ele, só o pacote. */
  avulso?: SimuladoDoPacote | null;
}) {
  const pre = pacote.fase === "pre-edital";
  const economia = pacote.somaCentavos - precoCentavos;
  const pessoal = precoCentavos < pacote.precoCentavos;
  const opcao =
    "flex min-w-0 flex-1 flex-col gap-3 rounded-lg border border-line bg-bg p-4";
  const so = !avulso;
  return (
    <section
      className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:p-6"
      aria-labelledby={`pacote-${pacote.cargoId}`}
    >
      <h2 id={`pacote-${pacote.cargoId}`} className="text-xl font-semibold">
        {titulo ??
          (so
            ? `Leve os ${pacote.simulados.length} com desconto`
            : "Escolha como comprar")}
      </h2>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div
          className={
            so ? `${opcao} sm:flex-row sm:items-center sm:gap-6` : opcao
          }
        >
          <div
            className={so ? "flex min-w-0 flex-1 flex-col gap-1" : "contents"}
          >
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
              <span className="font-medium">
                Pacote {pre ? "pré-edital" : "pós-edital"} ·{" "}
                {pacote.simulados.length} simulados
              </span>
              <span className="flex flex-none items-baseline gap-2 tabular-nums">
                {economia > 0 && (
                  <span className="text-sm text-muted tabular-nums line-through">
                    {formatarPreco(pacote.somaCentavos / 100)}
                  </span>
                )}
                <span className="text-xl font-semibold tabular-nums">
                  {formatarPreco(precoCentavos / 100)}
                </span>
              </span>
            </div>
            <p className="text-sm text-muted">
              {pacote.simulados.map((s) => s.titulo).join(", ")}.{" "}
              {pessoal
                ? "Preço especial para quem tem o pacote pré-edital."
                : economia > 0
                  ? `${pacote.descontoPct}% de desconto.`
                  : ""}
            </p>
          </div>
          <BotaoLink
            href={`/comprar?pacote=${pacote.cargoId}&fase=${pacote.fase}`}
            className={
              so
                ? "mt-auto w-full sm:mt-0 sm:w-auto sm:flex-none"
                : "mt-auto w-full"
            }
          >
            Comprar pacote
          </BotaoLink>
        </div>
        {avulso && (
          <div className={opcao}>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
              <span className="font-medium">Um simulado</span>
              <span className="text-xl font-semibold tabular-nums">
                {formatarPreco(avulso.precoCentavos / 100)}
              </span>
            </div>
            <p className="text-sm text-muted">
              Compre só o próximo, o {avulso.titulo}, e decida depois.
            </p>
            <BotaoLink
              href={`/comprar?simulado=${avulso.id}`}
              variante="secundario"
              className="mt-auto w-full"
            >
              Comprar o {avulso.titulo}
            </BotaoLink>
          </div>
        )}
      </div>
      {pre && (
        <p className="text-sm text-muted">
          Feitos com base no último concurso. Quando o edital novo sair, o
          pacote pré-edital deixa de ser vendido e quem comprou continua com
          acesso. O pacote pós-edital é outra compra
          {posComPreCentavos
            ? `, por ${formatarPreco(posComPreCentavos / 100)} para quem tem o pré`
            : ""}
          .
        </p>
      )}
    </section>
  );
}
