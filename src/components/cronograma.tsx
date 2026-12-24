import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/shadcn/card";
import { cn } from "@/lib/utils";
import { dataBR, diasEntre, rotuloData, situacaoHoje, type Evento, type SituacaoEvento } from "@/lib/cronograma";
import { Etiqueta } from "./ui";

/**
 * Linha do tempo do cronograma: passado em cima, futuro embaixo, com a marca "Hoje".
 * Ponto cheio = aconteceu; vazado = data marcada; tracejado = previsto. Cada ponto diz a origem.
 */

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const hojeExtenso = (hoje: string) => {
  const [a, m, d] = hoje.split("-");
  return `${d} ${MESES[Number(m) - 1]} ${a}`;
};

function Ponto({ s, className }: { s: SituacaoEvento; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block size-3 rounded-full ring-4 ring-bg",
        s === "aconteceu" && "bg-fg",
        s === "marcado" && "border-2 border-fg bg-bg",
        s === "previsto" && "border-2 border-dashed border-muted bg-bg",
        className,
      )}
    />
  );
}

export function LegendaCronograma() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted" aria-label="Legenda">
      <li className="flex items-center gap-2"><Ponto s="aconteceu" className="ring-0" />Aconteceu</li>
      <li className="flex items-center gap-2"><Ponto s="marcado" className="ring-0" />Data marcada</li>
      <li className="flex items-center gap-2"><Ponto s="previsto" className="ring-0" />Previsto</li>
    </ul>
  );
}

function Origem({ e }: { e: Evento }) {
  if (e.origem === "oficial")
    return (
      <a
        href={e.fonteUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={e.fonteNome ?? undefined}
        className="inline-flex items-center gap-0.5 text-sm font-medium text-grafico-texto hover:underline"
      >
        Fonte oficial <ArrowUpRight className="size-3.5" aria-hidden />
        {e.fonteNome && <span className="sr-only">: {e.fonteNome}</span>}
      </a>
    );
  return (
    <a
      href={e.fonteUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 text-sm text-muted underline decoration-dotted underline-offset-4 hover:text-fg"
    >
      Imprensa: {e.veiculo} <ArrowUpRight className="size-3.5" aria-hidden />
    </a>
  );
}

const GRADE = "relative grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[100px_24px_minmax(0,1fr)] sm:gap-x-4";
/** Trecho da linha vertical de cada item (contínua até hoje, tracejada depois). */
const trecho = (futuro: boolean, primeiro: boolean, ultimo: boolean) =>
  cn(
    "absolute left-[9px] w-0 border-l-2 border-line sm:left-[127px]",
    futuro && "border-dashed",
    primeiro ? "top-2" : "top-0",
    ultimo ? "h-2" : "bottom-0",
  );

function Item({ e, hoje, mostrarOrgao, primeiro, ultimo }: { e: Evento; hoje: string; mostrarOrgao: boolean; primeiro: boolean; ultimo: boolean }) {
  const s = situacaoHoje(e, hoje);
  const { dia, ano } = rotuloData(e);
  const futuro = s !== "aconteceu";
  const frase = (
    <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-base", s === "previsto" && "text-muted")}>
      {mostrarOrgao && (
        <span className="max-sm:w-full">
          <Etiqueta tom="accent">{e.orgaoCurto}</Etiqueta>
        </span>
      )}
      <span>{e.titulo}</span>
      {s !== "aconteceu" && <Etiqueta>{s === "previsto" ? "PREVISTO" : "MARCADO"}</Etiqueta>}
      {!e.publicado && <Etiqueta tom="warn">NÃO PUBLICADO</Etiqueta>}
    </span>
  );
  return (
    <li className={cn(GRADE, "pb-7")}>
      <span aria-hidden className={trecho(futuro, primeiro, ultimo)} />
      <span className="relative z-10 col-start-1 row-start-1 mt-1.5 justify-self-center sm:col-start-2">
        <Ponto s={s} />
      </span>
      <time
        dateTime={e.data}
        className="col-start-2 row-start-1 flex items-baseline gap-1.5 text-sm tabular-nums sm:col-start-1 sm:flex-col sm:items-end sm:gap-0 sm:pt-0.5 sm:text-right"
      >
        <span className={cn("font-semibold sm:text-base", s === "previsto" ? "text-muted" : "text-fg")}>{dia}</span>
        <span className="text-muted">{ano}</span>
      </time>
      <div className="col-start-2 row-start-2 pt-1.5 sm:col-start-3 sm:row-start-1 sm:pt-0">
        {e.noticiaSlug ? (
          <Card className="gap-2 rounded-xl border-line bg-surface px-5 py-4 shadow-none">
            {frase}
            <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <Link href={`/noticias/${e.noticiaSlug}`} className="inline-flex items-center gap-1 text-sm font-medium hover:underline">
                Ler notícia <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Origem e={e} />
            </span>
          </Card>
        ) : (
          <div className="flex flex-col gap-1">
            {frase}
            <span>
              <Origem e={e} />
            </span>
          </div>
        )}
      </div>
    </li>
  );
}

function MarcaHoje({ hoje, ultimo }: { hoje: string; ultimo: boolean }) {
  return (
    <li className={cn(GRADE, "pb-7")} aria-label={`Hoje, ${dataBR(hoje)}`}>
      {!ultimo && <span aria-hidden className={trecho(true, false, false)} />}
      <span aria-hidden className="relative z-10 col-start-1 row-start-1 mt-1.5 h-0.5 w-full self-start bg-ok sm:col-span-2" />
      <span className="col-start-2 row-start-1 flex items-center gap-2 text-xs font-semibold tracking-[0.08em] text-ok uppercase tabular-nums sm:col-start-3">
        Hoje · {hojeExtenso(hoje)}
        <span aria-hidden className="h-0.5 flex-1 bg-ok" />
      </span>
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
    <ol className="max-w-[880px]">
      {listaAntes}
      {marca}
      {listaDepois}
    </ol>
  );
}

/** "faltam 14 dias" / "é hoje" / "amanhã" */
export function textoFaltam(de: string, ate: string) {
  const n = diasEntre(de, ate);
  if (n <= 0) return "é hoje";
  if (n === 1) return "falta 1 dia";
  return `faltam ${n} dias`;
}
