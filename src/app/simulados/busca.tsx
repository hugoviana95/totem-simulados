"use client";

import { useMemo, useState } from "react";
import { BotaoLink, Cartao, Etiqueta } from "@/components/ui";
import type { EstadoSimulado, ItemBusca } from "@/lib/busca-simulados";

type Filtro = "todos" | "com-simulado" | "aberto";

/** Busca sem acento e sem diferença de maiúsculas. */
function normalizar(t: string) {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

const ACAO: Record<EstadoSimulado, { meta: (nota?: number, preco?: number) => string; acao: string; primario: boolean; resultado?: boolean }> = {
  andamento: { meta: () => "em andamento", acao: "Continuar", primario: true },
  feito: { meta: (n) => (n != null ? `${n}% de acertos` : "feito"), acao: "Ver resultado", primario: false, resultado: true },
  liberado: { meta: () => "liberado", acao: "Começar", primario: true },
  gratis: { meta: () => "grátis", acao: "Começar", primario: true },
  pago: { meta: (_n, preco) => (preco != null ? preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "pago"), acao: "Comprar", primario: false },
};

export function BuscaSimulados({ itens, exemplo }: { itens: ItemBusca[]; exemplo: boolean }) {
  const [termo, setTermo] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [banca, setBanca] = useState<string | null>(null);

  const bancas = useMemo(() => [...new Set(itens.map((i) => i.banca).filter(Boolean))].sort(), [itens]);

  const visiveis = useMemo(() => {
    const t = normalizar(termo.trim());
    return itens.filter((i) => {
      if (filtro === "com-simulado" && i.simulados.length === 0) return false;
      if (filtro === "aberto" && i.situacao !== "aberto") return false;
      if (banca && i.banca !== banca) return false;
      if (!t) return true;
      // Cada palavra digitada precisa aparecer em algum campo (ex.: "cebraspe pe").
      const texto = normalizar([i.orgao, i.orgaoCurto, i.cargo, i.banca, i.uf, ...i.simulados.map((s) => s.titulo)].join(" "));
      return t.split(/\s+/).every((p) => texto.includes(p));
    });
  }, [itens, termo, filtro, banca]);

  const contagem = (f: Filtro) =>
    itens.filter((i) => (f === "com-simulado" ? i.simulados.length > 0 : f === "aberto" ? i.situacao === "aberto" : true)).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <input
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Ex.: Polícia Civil, Cebraspe, PE, Escrivão"
          aria-label="Buscar simulados"
          className="h-12 w-full rounded-lg border border-line bg-surface px-4 text-[15px] text-fg placeholder:text-muted focus:border-accent focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Filtrar" className="flex gap-1 rounded-lg border border-line p-1 text-sm">
            {(
              [
                ["todos", "Todos"],
                ["com-simulado", "Com simulado"],
                ["aberto", "Edital aberto"],
              ] as const
            ).map(([v, rotulo]) => (
              <button
                key={v}
                type="button"
                aria-pressed={filtro === v}
                onClick={() => setFiltro(v)}
                className={`cursor-pointer rounded-md px-3 py-1.5 ${filtro === v ? "bg-accent-soft font-medium text-accent-text" : "text-muted hover:text-fg"}`}
              >
                {rotulo} <span className="font-mono text-xs">({contagem(v)})</span>
              </button>
            ))}
          </div>
          {bancas.length > 1 &&
            bancas.map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={banca === b}
                onClick={() => setBanca(banca === b ? null : b)}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-[13px] ${banca === b ? "border-accent bg-accent-soft text-fg" : "border-line text-muted hover:text-fg"}`}
              >
                {b}
              </button>
            ))}
          {exemplo && <span className="ml-auto font-mono text-[13px] text-muted">dados de exemplo</span>}
        </div>
      </div>

      <p className="text-sm text-muted" aria-live="polite">
        {visiveis.length} {visiveis.length === 1 ? "concurso encontrado" : "concursos encontrados"}
      </p>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
        {visiveis.map((i) => (
          <Cartao key={i.id} className="flex flex-col gap-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-xs tracking-[0.06em] text-muted uppercase">
                  {[i.banca, i.uf].filter(Boolean).join(" · ")}
                </span>
                <h2 className="text-base font-semibold">{i.orgao}</h2>
                <span className="text-sm text-muted">{i.cargo}</span>
              </div>
              <span className="flex-none whitespace-nowrap">
                {i.situacao === "aberto" ? (
                  <Etiqueta tom="ok">EDITAL ABERTO</Etiqueta>
                ) : i.situacao === "previsto" ? (
                  <Etiqueta tom="warn">PREVISTO</Etiqueta>
                ) : null}
              </span>
            </div>
            <span className="font-mono text-[13px] text-muted">Prova: {i.dataProva}</span>
            {i.simulados.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {i.simulados.map((s) => {
                  const a = ACAO[s.estado];
                  return (
                    <li key={s.id} className="flex items-center justify-between gap-3 border-t border-line pt-3">
                      <span className="text-[15px]">
                        {s.titulo} <span className="font-mono text-[13px] text-muted">· {a.meta(s.nota, s.preco)}</span>
                      </span>
                      <BotaoLink
                        href={a.resultado ? `/simulados/${s.id}/resultado` : `/simulados/${s.id}`}
                        variante={a.primario ? "primario" : "secundario"}
                        className="flex-none whitespace-nowrap"
                      >
                        {a.acao}
                      </BotaoLink>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="border-t border-line pt-3 text-sm text-muted">Simulado em breve.</p>
            )}
          </Cartao>
        ))}
      </div>
      {visiveis.length === 0 && <p className="text-muted">Nenhum concurso com esse filtro. Tente outra palavra.</p>}
    </div>
  );
}
