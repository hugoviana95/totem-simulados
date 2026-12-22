"use client";

import type { ComponentProps } from "react";
import Link from "next/link";

/** Link que guarda o concurso escolhido no navegador, para vir pré-marcado em /comecar depois do cadastro. */
export function LinkMarcandoConcurso({ concurso, ...props }: ComponentProps<typeof Link> & { concurso: string }) {
  return (
    <Link
      {...props}
      onClick={() => {
        try {
          localStorage.setItem("totem:edital", concurso);
        } catch {}
      }}
    />
  );
}
