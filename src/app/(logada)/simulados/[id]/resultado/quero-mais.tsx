"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/components/ui";
import type { FaseEdital } from "@/lib/dados";
import { pedirMaisSimulado } from "@/app/(logada)/comprar/acoes";

/** "Quero mais um simulado deste concurso": mede a demanda antes de produzir um simulado extra. */
export function QueroMais({ cargo, fase, jaPediu }: { cargo: string; fase: FaseEdital; jaPediu: boolean }) {
  const [pedido, setPedido] = useState(jaPediu);
  const [erro, setErro] = useState(false);
  const [enviando, iniciar] = useTransition();
  return (
    <section className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface p-6" aria-labelledby="quero-mais">
      <h2 id="quero-mais" className="text-xl font-semibold">Você fez todos os simulados do pacote</h2>
      <p className="text-sm text-muted">
        {pedido
          ? "Pedido registrado. Se mais alunos pedirem, lançamos um simulado extra deste concurso e avisamos você."
          : "Quer treinar mais? Peça um simulado extra deste concurso. Se houver procura, lançamos e avisamos você."}
      </p>
      {!pedido && (
        <Botao
          className="w-full sm:w-fit"
          carregando={enviando}
          onClick={() =>
            iniciar(async () => {
              setErro(false);
              const r = await pedirMaisSimulado(cargo, fase);
              if (r.ok) setPedido(true);
              else setErro(true);
            })
          }
        >
          Quero mais um simulado deste concurso
        </Botao>
      )}
      {erro && <p role="alert" className="text-sm text-danger">Não conseguimos registrar o pedido. Tente de novo.</p>}
    </section>
  );
}
