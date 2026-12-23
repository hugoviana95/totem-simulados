"use client";

import { useEffect, useState, useTransition } from "react";
import { Seletor } from "@/components/seletor";
import { useRouter } from "next/navigation";
import { Girando } from "@/components/ui";
import { definirConcurso } from "./acoes";

export type OpcaoConcurso = { id: string; rotulo: string };

/** Seletor "Meu concurso" do painel: grava na conta e recarrega o painel filtrado. */
export function SeletorConcurso({ opcoes, atual, abrir = false, compacto = false }: { opcoes: OpcaoConcurso[]; atual: string | null; abrir?: boolean; compacto?: boolean }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  void abrir;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="meu-concurso" className={compacto ? "sr-only" : "text-sm font-medium text-muted"}>
        {compacto ? "Trocar concurso" : "Meu concurso"}
      </label>
      <div className="flex items-center gap-2">
        <Seletor
          id="meu-concurso"
          value={atual ?? ""}
          disabled={pendente}
          rotulo={compacto ? "Trocar concurso" : "Meu concurso"}
          onChange={(valor) => {
            const v = valor || null;
            setErro(null);
            iniciar(async () => {
              const r = await definirConcurso(v);
              if (r.erro) setErro(r.erro);
              else router.refresh();
            });
          }}
          opcoes={[{ valor: "", rotulo: compacto ? "Trocar concurso" : "Escolha seu concurso…" }, ...opcoes.map((o) => ({ valor: o.id, rotulo: o.rotulo }))]}
          className={compacto ? "sm:w-56" : "sm:w-auto sm:min-w-[320px]"}
        />
        {pendente && <Girando />}
      </div>
      {erro && <p className="text-sm text-danger">{erro}</p>}
    </div>
  );
}

/**
 * Aluno sem concurso salvo que já escolheu um na página inicial (guardado no navegador):
 * aproveita essa escolha em vez de perguntar de novo.
 */
export function AproveitarEscolha({ validos }: { validos: string[] }) {
  const router = useRouter();
  useEffect(() => {
    let id: string | null = null;
    try {
      id = localStorage.getItem("totem:edital");
    } catch {}
    if (!id || !validos.includes(id)) return;
    definirConcurso(id).then((r) => !r.erro && router.refresh());
  }, [validos, router]);
  return null;
}
