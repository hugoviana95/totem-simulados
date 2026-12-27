import { BotaoLink } from "@/components/ui";
import { formatarPreco } from "@/lib/dados";
import type { Pacote } from "@/lib/pacotes";

/**
 * Oferta do pacote do cargo (pré ou pós-edital). precoCentavos pode ser o preço desta conta
 * (já com o que ela tem descontado); o valor cobrado é sempre recalculado no servidor, no /comprar.
 */
export function CartaoPacote({
  pacote,
  precoCentavos = pacote.precoCentavos,
  posComPreCentavos,
  titulo,
}: {
  pacote: Pacote;
  precoCentavos?: number;
  posComPreCentavos?: number;
  titulo?: string;
}) {
  const pre = pacote.fase === "pre-edital";
  const economia = pacote.somaCentavos - precoCentavos;
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-6" aria-labelledby={`pacote-${pacote.fase}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`pacote-${pacote.fase}`} className="text-xl font-semibold">
          {titulo ?? `Pacote ${pre ? "pré-edital" : "pós-edital"}: ${pacote.simulados.length} simulados`}
        </h2>
        <span className="flex items-baseline gap-2">
          {economia > 0 && <span className="text-sm text-muted tabular-nums line-through">{formatarPreco(pacote.somaCentavos / 100)}</span>}
          <span className="text-2xl font-semibold tabular-nums">{formatarPreco(precoCentavos / 100)}</span>
        </span>
      </div>
      <p className="text-sm text-muted">
        {pacote.simulados.map((s) => s.titulo).join(", ")}
        {precoCentavos < pacote.precoCentavos
          ? ". O valor já desconta o que você pagou por simulados deste pacote."
          : economia > 0
            ? `, por ${formatarPreco(economia / 100)} a menos que comprar um por um.`
            : "."}
      </p>
      {pre && (
        <p className="text-sm text-muted">
          Feitos com base no último concurso. Quando o edital novo sair, este pacote deixa de ser vendido e quem comprou continua com acesso. O pacote pós-edital é outra compra
          {posComPreCentavos ? `, por ${formatarPreco(posComPreCentavos / 100)} para quem tem o pré` : ""}.
        </p>
      )}
      <BotaoLink href={`/comprar?pacote=${pacote.cargoId}&fase=${pacote.fase}`} className="w-full sm:w-fit">
        Comprar pacote
      </BotaoLink>
    </section>
  );
}
