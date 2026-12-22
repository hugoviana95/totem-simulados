"use client";

import type { ReactNode } from "react";

/** Formulário de sair que apaga do navegador o concurso escolhido, para não passar para a próxima conta. */
export function FormSair({ acao, children }: { acao: () => Promise<void>; children: ReactNode }) {
  return (
    <form
      action={acao}
      onSubmit={() => {
        try {
          localStorage.removeItem("totem:edital");
        } catch {}
      }}
    >
      {children}
    </form>
  );
}
