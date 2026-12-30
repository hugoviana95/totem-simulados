import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/shadcn/badge";
import { Card } from "@/components/shadcn/card";
import { cn } from "@/lib/utils";
import { dataBR, diasEntre, rotuloData, situacaoHoje, type Evento } from "@/lib/cronograma";
import { Etiqueta } from "./ui";

/**
 * Linha do tempo do cronograma: passado em cima, futuro embaixo, com a marca "Hoje".
 * Ponto cheio azul = fonte oficial; anel azul = imprensa; tracejado = previsto. Cada item traz a fonte.
 */

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const hojeExtenso = (hoje: string) => {
  const [a, m, d] = hoje.split("-");
  return `${d} ${MESES[Number(m) - 1]} ${a}`;
};

type Marca = "oficial" | "imprensa" | "previsto";
const marcaDe = (e: Evento): Marca => (e.situacao === "previsto" ? "previsto" : e.origem);
const ROTULO: Record<Marca, string> = { oficial: "Oficial", imprensa: "Imprensa", previsto: "Previsto" };

/** Ponto da linha: cheio azul = fonte oficial; anel azul = imprensa; tracejado = previsto. */
function Ponto({ m, className }: { m: Marca; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block size-3 rounded-full",
        m === "oficial" && "bg-grafico",
        m === "imprensa" && "border-2 border-grafico bg-surface",
        m === "previsto" && "border-2 border-dashed border-faint bg-surface",
        className,
      )}
    />
  );
}

export function LegendaCronograma() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted" aria-label="Legenda">
      {(["oficial", "imprensa", "previsto"] as const).map((m) => (
        <li key={m} className="flex items-center gap-2">
          <Ponto m={m} />
          {ROTULO[m]}
        </li>
      ))}
    </ul>
  );
}

function Fonte({ e }: { e: Evento }) {
  const nome = e.origem === "oficial" ? (e.fonteNome ?? "Fonte oficial") : (e.veiculo ?? e.fonteNome ?? "Imprensa");
  return (
    <a
      href={e.fonteUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-w-0 items-center gap-0.5 text-[13px] text-muted underline decoration-line underline-offset-4 hover:text-fg"
    >
      <span className="truncate">{nome}</span> <ArrowUpRight className="size-3.5 flex-none" aria-hidden />
    </a>
  );
}

const GRADE = "relative grid grid-cols-[12px_minmax(0,1fr)] gap-x-4 sm:grid-cols-[130px_12px_minmax(0,1fr)] sm:gap-x-5";
/** Trecho da linha vertical de cada item (contínua até hoje, tracejada depois). */
const trecho = (futuro: boolean, primeiro: boolean, ultimo: boolean) =>
  cn(
    "absolute left-[5px] w-0 border-l-2 border-line sm:left-[155px]",
    futuro && "border-dashed",
    primeiro ? "top-2" : "top-0",
    ultimo ? "h-2" : "bottom-0",
  );

function Item({ e, hoje, mostrarOrgao, primeiro, ultimo }: { e: Evento; hoje: string; mostrarOrgao: boolean; primeiro: boolean; ultimo: boolean }) {
  const s = situacaoHoje(e, hoje);
  const m = marcaDe(e);
  const { dia, ano } = rotuloData(e);
  const previsto = m === "previsto";
  return (
    <li className={cn(GRADE, "pb-6 last:pb-0")}>
      <span aria-hidden className={trecho(s !== "aconteceu", primeiro, ultimo)} />
      <span className="relative z-10 col-start-1 row-span-2 row-start-1 mt-1 justify-self-center sm:col-start-2 sm:row-span-1">
        <Ponto m={m} className="ring-4 ring-surface" />
      </span>
      <time dateTime={e.data} className="col-start-2 row-start-1 text-[13px] text-muted tabular-nums sm:col-start-1 sm:pt-0.5 sm:text-right">
        {dia} {ano}
      </time>
      <div className="col-start-2 row-start-2 flex min-w-0 flex-col gap-1.5 pt-0.5 sm:col-start-3 sm:row-start-1 sm:pt-0">
        <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold", previsto && "text-muted")}>
          {mostrarOrgao && <Etiqueta tom="accent">{e.orgaoCurto}</Etiqueta>}
          {e.titulo}
          {!e.publicado && <Etiqueta tom="warn">NÃO PUBLICADO</Etiqueta>}
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <Badge
            variant="outline"
            className={cn(
              "rounded-md border-line font-medium",
              m === "oficial" && "border-transparent bg-grafico/15 text-grafico-texto",
              m === "imprensa" && "text-grafico-texto",
              previsto && "border-dashed text-muted",
            )}
          >
            {ROTULO[m]}
          </Badge>
          <Fonte e={e} />
          {e.noticiaSlug && (
            <Link href={`/noticias/${e.noticiaSlug}`} className="inline-flex items-center gap-1 text-[13px] font-medium hover:underline">
              Ler notícia <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          )}
        </span>
      </div>
    </li>
  );
}

function MarcaHoje({ hoje, ultimo }: { hoje: string; ultimo: boolean }) {
  return (
    <li className={cn(GRADE, "pb-6 last:pb-0")} aria-label={`Hoje, ${dataBR(hoje)}`}>
      {!ultimo && <span aria-hidden className={trecho(true, false, false)} />}
      <span aria-hidden className="relative z-10 col-start-1 row-start-1 mt-1 size-3 justify-self-center rounded-full bg-ok ring-4 ring-surface sm:col-start-2" />
      <span className="col-start-2 row-start-1 flex items-center gap-2 text-xs font-semibold tracking-[0.08em] text-ok uppercase tabular-nums sm:col-start-1 sm:justify-end sm:pt-0.5">
        Hoje
      </span>
      <span className="col-start-2 row-start-2 text-[13px] text-muted tabular-nums sm:col-start-3 sm:row-start-1 sm:pt-0.5">{hojeExtenso(hoje)}</span>
    </li>
  );
}

export function LinhaCronograma({ eventos, hoje, mostrarOrgao = false }: { eventos: Evento[]; hoje: string; mostrarOrgao?: boolean }) {
  const corte = eventos.findIndex((e) => situacaoHoje(e, hoje) !== "aconteceu");
  const antes = corte === -1 ? eventos : eventos.slice(0, corte);
  const depois = corte === -1 ? [] : eventos.slice(corte);
  const total = eventos.length + 1;
  let i = 0;
  const item = (e: Evento) => {
    const n = i++;
    return <Item key={e.id} e={e} hoje={hoje} mostrarOrgao={mostrarOrgao} primeiro={n === 0} ultimo={n === total - 1} />;
  };
  const listaAntes = antes.map(item);
  const marca = <MarcaHoje key="hoje" hoje={hoje} ultimo={i++ === total - 1} />;
  const listaDepois = depois.map(item);
  return (
    <Card className="max-w-[880px] rounded-xl border-line bg-surface p-5 shadow-none sm:p-7">
      <ol>
        {listaAntes}
        {marca}
        {listaDepois}
      </ol>
    </Card>
  );
}

/** "faltam 14 dias" / "é hoje" / "amanhã" */
export function textoFaltam(de: string, ate: string) {
  const n = diasEntre(de, ate);
  if (n <= 0) return "é hoje";
  if (n === 1) return "falta 1 dia";
  return `faltam ${n} dias`;
}
