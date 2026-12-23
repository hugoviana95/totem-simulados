import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ConteudoBotao } from "./carregando";
import { ConteudoLink } from "./conteudo-link";
import { buttonVariants } from "./shadcn/button";
import { Card } from "./shadcn/card";
import { Badge } from "./shadcn/badge";
import { cn } from "@/lib/utils";

export { ConteudoBotao, Girando } from "./carregando";

type Variante = "primario" | "secundario" | "fantasma";

const base =
  "relative inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
const variantes: Record<Variante, string> = {
  // Todos iguais (pedido do Hugo, 22/12): borda fina, fundo de bloco e cinza no hover.
  primario: "border border-botao-borda bg-botao text-fg hover:bg-botao-hover",
  secundario: "border border-botao-borda bg-botao text-fg hover:bg-botao-hover",
  fantasma: "border border-botao-borda bg-botao text-fg hover:bg-botao-hover",
};
const tamanhos = {
  sm: "h-8 px-3 text-sm",
  md: "h-9 px-3.5 text-sm",
  lg: "h-10 px-4 text-sm sm:h-11 sm:px-5 sm:text-base",
};

/** Botões do site = Button do shadcn (variante outline, com as cores --botao) nos tamanhos do site. */
export function botaoClasses(variante: Variante = "primario", tamanho: keyof typeof tamanhos = "md") {
  return cn(buttonVariants({ variant: "outline" }), base, variantes[variante], tamanhos[tamanho]);
}

/**
 * Com `icone`, em tela pequena o botão mostra só o ícone (quadrado) e o texto vira o nome acessível;
 * a partir de `sm`, ícone + texto.
 */
function ComIcone({ icone, children }: { icone?: ReactNode; children: ReactNode }) {
  if (!icone) return <>{children}</>;
  return (
    <>
      <span aria-hidden="true" className="inline-flex h-4 w-4 items-center justify-center">
        {icone}
      </span>
      <span className="sr-only sm:not-sr-only">{children}</span>
    </>
  );
}

const quadrado = "max-sm:aspect-square max-sm:px-0";

export function BotaoLink({
  variante = "primario",
  tamanho = "md",
  className = "",
  icone,
  children,
  ...props
}: ComponentProps<typeof Link> & { variante?: Variante; tamanho?: keyof typeof tamanhos; icone?: ReactNode }) {
  return (
    <Link {...props} className={`${botaoClasses(variante, tamanho)} ${icone ? quadrado : ""} ${className}`}>
      <ConteudoLink>
        <ComIcone icone={icone}>{children}</ComIcone>
      </ConteudoLink>
    </Link>
  );
}

export function Botao({
  variante = "primario",
  tamanho = "md",
  className = "",
  carregando,
  disabled,
  icone,
  children,
  ...props
}: ComponentProps<"button"> & { variante?: Variante; tamanho?: keyof typeof tamanhos; carregando?: boolean; icone?: ReactNode }) {
  return (
    <button
      {...props}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={`${botaoClasses(variante, tamanho)} ${icone ? quadrado : ""} ${carregando ? "disabled:cursor-wait disabled:opacity-100" : ""} ${className}`}
    >
      <ConteudoBotao carregando={carregando}>
        <ComIcone icone={icone}>{children}</ComIcone>
      </ConteudoBotao>
    </button>
  );
}

/** Bloco do site = Card do shadcn, sem o espaçamento interno padrão (cada tela define o seu). */
export function Cartao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Card className={cn("block gap-0 rounded-xl border-line bg-surface py-0 shadow-none", className)}>{children}</Card>;
}

export function Etiqueta({
  children,
  tom = "neutro",
}: {
  children: ReactNode;
  tom?: "neutro" | "ok" | "warn" | "accent";
}) {
  const cores = {
    neutro: "border border-line text-muted",
    ok: "bg-ok-soft text-ok",
    warn: "bg-warn-soft text-warn",
    accent: "bg-tag-soft text-tag-text",
  };
  return (
    <Badge variant="outline" className={cn("rounded-full border-transparent px-2.5 py-1 font-mono text-xs font-semibold", cores[tom])}>
      {children}
    </Badge>
  );
}

const FASES = {
  "pre-edital": { rotulo: "PRÉ-EDITAL", dica: "Feito antes do edital sair, com base no edital anterior." },
  "pos-edital": { rotulo: "PÓS-EDITAL", dica: "Feito sobre o edital publicado." },
} as const;

/** Etiqueta que diz se o simulado foi feito antes (pré-edital) ou depois (pós-edital) do edital. */
export function EtiquetaFase({ fase }: { fase?: "pre-edital" | "pos-edital" }) {
  if (!fase) return null;
  const f = FASES[fase];
  return (
    <span title={f.dica} className="inline-flex">
      <Etiqueta tom={fase === "pre-edital" ? "warn" : "ok"}>{f.rotulo}</Etiqueta>
    </span>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1120px] px-6 ${className}`}>{children}</div>;
}

/** Média de estrelas do simulado (só aparece com 5+ avaliações). */
export function NotaEstrelas({ avaliacao }: { avaliacao?: { media: number; total: number } }) {
  if (!avaliacao) return null;
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted tabular-nums" title={`${avaliacao.total} avaliações`}>
      <span aria-hidden="true" className="text-warn">★</span>
      {avaliacao.media.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
      <span>({avaliacao.total})</span>
    </span>
  );
}
