"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { clicouSimuladoGratis } from "@/lib/pixel";

/** Link que guarda o concurso escolhido no navegador, para vir pré-marcado em /comecar depois do cadastro. */
export function LinkMarcandoConcurso({
  concurso,
  gratis,
  ...props
}: ComponentProps<typeof Link> & { concurso: string; /** Botão do simulado grátis: conta a etapa "tocou no botão". */ gratis?: boolean }) {
  return (
    <Link
      {...props}
      onClick={() => {
        try {
          localStorage.setItem("totem:edital", concurso);
        } catch {}
        if (gratis) clicouSimuladoGratis(concurso);
      }}
    />
  );
}
