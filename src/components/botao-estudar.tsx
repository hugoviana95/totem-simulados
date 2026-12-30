"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/shadcn/button";
import { ConteudoBotao } from "@/components/carregando";
import { estudarConcurso } from "@/app/(logada)/painel/acoes";

/** Grava o concurso na conta e abre o painel com ele. Vale também para concurso ainda sem simulado. */
export function BotaoEstudar({ cargo, rotulo = "Estudar para este concurso", className }: { cargo: string; rotulo?: string; className?: string }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className={`relative ${className ?? ""}`}
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            setErro(null);
            const r = await estudarConcurso(cargo);
            if (r?.erro) setErro(r.erro);
          })
        }
      >
        <ConteudoBotao carregando={pendente}>{rotulo}</ConteudoBotao>
      </Button>
      {erro && <span className="text-sm text-warn">{erro}</span>}
    </>
  );
}
