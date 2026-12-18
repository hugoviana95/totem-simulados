"use client";

import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import { ConteudoBotao } from "./carregando";

/** Dentro de um BotaoLink: mostra o carregamento enquanto a página seguinte não abre. */
export function ConteudoLink({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <ConteudoBotao carregando={pending}>{children}</ConteudoBotao>;
}
