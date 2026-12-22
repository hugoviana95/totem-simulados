"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Girando } from "@/components/ui";
import { definirConcurso } from "./acoes";

export type OpcaoConcurso = { id: string; rotulo: string };

/** Seletor "Meu concurso" do painel: grava na conta e recarrega o painel filtrado. */
export function SeletorConcurso({ opcoes, atual, abrir = false, compacto = false }: { opcoes: OpcaoConcurso[]; atual: string | null; abrir?: boolean; compacto?: boolean }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const ref = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (abrir) ref.current?.focus();
  }, [abrir]);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="meu-concurso" className={compacto ? "sr-only" : "text-sm font-medium text-muted"}>
        {compacto ? "Trocar concurso" : "Meu concurso"}
      </label>
      <div className="flex items-center gap-2">
        <select
          id="meu-concurso"
          ref={ref}
          value={atual ?? ""}
          disabled={pendente}
          onChange={(e) => {
            const v = e.target.value || null;
            setErro(null);
            iniciar(async () => {
              const r = await definirConcurso(v);
              if (r.erro) setErro(r.erro);
              else router.refresh();
            });
          }}
          className={`h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-fg focus:border-accent focus:outline-none disabled:opacity-60 ${compacto ? "sm:w-56" : "sm:w-auto sm:min-w-[320px]"}`}
        >
          <option value="">{compacto ? "Trocar concurso" : "Escolha seu concurso…"}</option>
          {opcoes.map((o) => (
            <option key={o.id} value={o.id}>
              {o.rotulo}
            </option>
          ))}
        </select>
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
