import type { ReactNode } from "react";

/** Ícone de carregamento (gira; herda a cor do texto). */
export function Girando({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-[spin_1.5s_linear_infinite] ${className}`}
    />
  );
}

/** Conteúdo do botão; carregando, o texto some (sem mudar a largura) e o ícone gira no lugar. */
export function ConteudoBotao({ carregando, children }: { carregando?: boolean; children: ReactNode }) {
  return (
    <>
      <span className={`inline-flex items-center justify-center gap-2 ${carregando ? "invisible" : ""}`}>{children}</span>
      {carregando && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Girando />
          <span className="sr-only">Carregando</span>
        </span>
      )}
    </>
  );
}

/** Bloco de esqueleto (carregamento no formato do conteúdo). */
export function Esqueleto({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`esqueleto block ${className}`} />;
}

/** Esqueleto de uma lista de cartões (simulados, tabelas, seções). */
export function EsqueletoLista({ linhas = 3, className = "" }: { linhas?: number; className?: string }) {
  return (
    <div role="status" aria-label="Carregando" className={`flex flex-col gap-3 ${className}`}>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface p-5">
          <Esqueleto className="h-4 w-2/5" />
          <Esqueleto className="h-3 w-4/5" />
          <Esqueleto className="h-3 w-3/5" />
        </div>
      ))}
      <span className="sr-only">Carregando…</span>
    </div>
  );
}

/** Esqueleto da tela de prova: cabeçalho, enunciado e cinco alternativas. */
export function EsqueletoProva() {
  return (
    <div role="status" aria-label="Carregando a prova" className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6">
      <Esqueleto className="h-12 w-full" />
      <div className="flex flex-col gap-3">
        <Esqueleto className="h-3 w-32" />
        <Esqueleto className="h-4 w-full" />
        <Esqueleto className="h-4 w-11/12" />
        <Esqueleto className="h-4 w-3/4" />
      </div>
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Esqueleto key={i} className="h-14 w-full rounded-[10px]" />
        ))}
      </div>
      <span className="sr-only">Carregando a prova…</span>
    </div>
  );
}
