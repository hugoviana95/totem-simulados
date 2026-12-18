"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { Botao } from "./ui";

/** Botão de envio de formulário que mostra o carregamento enquanto a ação roda no servidor. */
export function BotaoEnviar(props: ComponentProps<typeof Botao>) {
  const { pending } = useFormStatus();
  return <Botao type="submit" {...props} carregando={pending || props.carregando} />;
}
