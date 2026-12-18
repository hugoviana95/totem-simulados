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
