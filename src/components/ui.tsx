import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ConteudoBotao } from "./carregando";
import { ConteudoLink } from "./conteudo-link";

export { ConteudoBotao, Girando } from "./carregando";

type Variante = "primario" | "secundario" | "fantasma";

const base =
  "relative inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
const variantes: Record<Variante, string> = {
  primario: "bg-accent text-ink font-semibold hover:brightness-110",
  secundario: "border border-line bg-transparent text-fg hover:bg-surface",
  fantasma: "text-muted hover:text-fg",
};
const tamanhos = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-9 px-3.5 text-sm",
  lg: "h-11 px-5 text-[15px]",
};

export function botaoClasses(variante: Variante = "primario", tamanho: keyof typeof tamanhos = "md") {
  return `${base} ${variantes[variante]} ${tamanhos[tamanho]}`;
}

export function BotaoLink({
  variante = "primario",
  tamanho = "md",
  className = "",
  children,
  ...props
}: ComponentProps<typeof Link> & { variante?: Variante; tamanho?: keyof typeof tamanhos }) {
  return (
    <Link {...props} className={`${botaoClasses(variante, tamanho)} ${className}`}>
      <ConteudoLink>{children}</ConteudoLink>
    </Link>
  );
}

export function Botao({
  variante = "primario",
  tamanho = "md",
  className = "",
  carregando,
  disabled,
  children,
  ...props
}: ComponentProps<"button"> & { variante?: Variante; tamanho?: keyof typeof tamanhos; carregando?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={`${botaoClasses(variante, tamanho)} ${carregando ? "disabled:cursor-wait disabled:opacity-100" : ""} ${className}`}
    >
      <ConteudoBotao carregando={carregando}>{children}</ConteudoBotao>
    </button>
  );
}

export function Cartao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-line bg-surface ${className}`}>{children}</div>;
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
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 font-mono text-xs font-semibold ${cores[tom]}`}>
      {children}
    </span>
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
      <Etiqueta tom={fase === "pre-edital" ? "warn" : "neutro"}>{f.rotulo}</Etiqueta>
    </span>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1120px] px-6 ${className}`}>{children}</div>;
}
