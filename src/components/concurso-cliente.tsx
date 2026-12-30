"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LinkMarcandoConcurso } from "./marcar-concurso";
import { botaoClasses } from "./ui";

/** Barras de "Como a prova é cobrada": crescem uma vez, quando entram na tela. */
export function BarrasMaterias({ materias }: { materias: { nome: string; questoes: number }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(
      (e) => {
        if (e[0].isIntersecting) {
          setVisto(true);
          o.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const max = Math.max(1, ...materias.map((m) => m.questoes));
  return (
    <div ref={ref} className="mt-10 grid gap-1 min-[900px]:grid-cols-2 min-[900px]:gap-x-16">
      {materias.map((m) => (
        <div key={m.nome} className="grid grid-cols-[minmax(0,1fr)_40px] items-center gap-x-4 gap-y-2 border-b border-line py-3">
          <span className="text-[15px]">{m.nome}</span>
          <b className="text-right text-[15px] font-semibold tabular-nums">{m.questoes}</b>
          <span className="col-span-2 block h-1 overflow-hidden rounded-sm bg-line">
            <span
              className="block h-full origin-left bg-grafico transition-transform duration-900 ease-(--ease-out) motion-reduce:transition-none"
              style={{ transform: `scaleX(${visto ? m.questoes / max : 0})` }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

/** Celular: barra presa embaixo com o grátis, só depois que o painel do grátis sai da tela. */
export function BarraGratis({ alvo, concurso, href, titulo, detalhe, children }: { alvo: string; concurso: string; href: string; titulo: string; detalhe: string; children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = document.getElementById(alvo);
    if (!el) return;
    const o = new IntersectionObserver((e) => setOn(!e[0].isIntersecting && e[0].boundingClientRect.top < 0));
    o.observe(el);
    return () => o.disconnect();
  }, [alvo]);
  return (
    <div
      aria-hidden={!on}
      className={`fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-3 rounded-[14px] border border-line bg-surface/95 py-2.5 pr-2.5 pl-4 backdrop-blur-md transition-transform duration-[320ms] ease-(--ease-drawer) min-[960px]:hidden motion-reduce:transition-opacity ${on ? "translate-y-0" : "pointer-events-none translate-y-[140%]"}`}
    >
      <span className="min-w-0 text-[13px] text-muted">
        <b className="block text-sm text-fg">{titulo}</b>
        {detalhe}
      </span>
      <LinkMarcandoConcurso concurso={concurso} gratis href={href} tabIndex={on ? 0 : -1} className={`${botaoClasses("primario", "md")} h-11! flex-none px-4!`}>
        {children}
      </LinkMarcandoConcurso>
    </div>
  );
}
