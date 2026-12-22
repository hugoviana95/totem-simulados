"use client";

import { useEffect } from "react";
import { Botao, BotaoLink, Container } from "@/components/ui";
import { EMAIL_CONTATO } from "@/lib/contato";

export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="flex flex-col items-start gap-4 py-24">
      <p className="text-sm font-medium text-danger">Algo deu errado</p>
      <h1 className="text-[32px] leading-tight font-bold tracking-tight">Não conseguimos carregar esta página</h1>
      <p className="max-w-[60ch] text-base leading-relaxed text-muted">
        Pode ser uma falha passageira na conexão. Tente de novo. Se continuar, escreva para{" "}
        <a href={`mailto:${EMAIL_CONTATO}`} className="text-fg underline">
          {EMAIL_CONTATO}
        </a>
        {error.digest ? (
          <>
            {" "}
            e informe o código <span className="tabular-nums text-fg">{error.digest}</span>
          </>
        ) : null}
        .
      </p>
      <div className="flex flex-wrap gap-3">
        <Botao onClick={reset}>Tentar de novo</Botao>
        <BotaoLink href="/painel" variante="secundario">
          Ir para o painel
        </BotaoLink>
      </div>
    </Container>
  );
}
