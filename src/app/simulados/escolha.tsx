"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MenuCarreiras, carreiraInicial, noFiltro, resumirOrgaos } from "@/components/menu-carreiras";
import { Cartao, Etiqueta } from "@/components/ui";
import type { ItemBusca } from "@/lib/busca-simulados";
import type { Carreira } from "@/lib/dados";

/** Mesma chave da página inicial: o edital escolhido lá já aparece marcado aqui. */
const CHAVE = "totem:edital";

type Filtro = "todos" | "com-simulado" | "aberto";

/** Busca sem acento e sem diferença de maiúsculas. */
function normalizar(t: string) {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

type Concurso = {
  chave: string;
  orgao: string;
  orgaoCurto: string;
  banca: string;
  uf: string;
  situacao: ItemBusca["situacao"];
  vagas: ItemBusca[];
};

/** Junta os cargos do mesmo edital (mesmo órgão, banca e estado), na ordem em que vieram. */
function agrupar(itens: ItemBusca[]): Concurso[] {
  const porChave = new Map<string, Concurso>();
  for (const i of itens) {
    const chave = [i.orgao, i.banca, i.uf].join("|");
    const c = porChave.get(chave);
    if (c) c.vagas.push(i);
    else porChave.set(chave, { chave, orgao: i.orgao, orgaoCurto: i.orgaoCurto, banca: i.banca, uf: i.uf, situacao: i.situacao, vagas: [i] });
  }
  return [...porChave.values()];
}

/**
 * Primeiro passo da tela de simulados: o aluno escolhe o edital e a vaga (cargo).
 * Cada vaga leva para /simulados?cargo=<id>, com os simulados disponíveis dela.
 */
export function EscolhaVaga({ itens, carreiras, exemplo }: { itens: ItemBusca[]; carreiras: Carreira[]; exemplo: boolean }) {
  const [termo, setTermo] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [salvo, setSalvo] = useState<string | null>(null);

  // Menu de carreiras: carreira aberta e órgão escolhido (null = todos os órgãos da carreira).
  const resumo = useMemo(
    () => resumirOrgaos(itens.map((i) => ({ orgaoId: i.orgaoId, simulados: i.simulados.length, aberto: i.situacao === "aberto" }))),
    [itens],
  );
  const [carreiraId, setCarreiraId] = useState(() => carreiraInicial(carreiras, resumo));
  const [orgao, setOrgao] = useState<string | null>(null);
  const carreira = carreiras.find((c) => c.id === carreiraId);
  const orgaoEscolhido = carreira?.orgaos.find((o) => o.id === orgao);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência só existe no navegador
      setSalvo(localStorage.getItem(CHAVE));
    } catch {}
  }, []);

  function lembrar(id: string) {
    try {
      localStorage.setItem(CHAVE, id);
    } catch {}
  }

  const concursos = useMemo(() => agrupar(itens), [itens]);

  const visiveis = useMemo(() => {
    const t = normalizar(termo.trim());
    return concursos
      .filter((c) => noFiltro(c.vagas[0]?.orgaoId, carreira, orgao))
      .filter((c) => (filtro === "aberto" ? c.situacao === "aberto" : true))
      .map((c) => {
        const vagas = c.vagas.filter((v) => {
          if (filtro === "com-simulado" && v.simulados.length === 0) return false;
          if (!t) return true;
          // Cada palavra digitada precisa aparecer em algum campo (ex.: "cebraspe pe").
          const texto = normalizar([c.orgao, c.orgaoCurto, c.banca, c.uf, v.cargo].join(" "));
          return t.split(/\s+/).every((p) => texto.includes(p));
        });
        return { ...c, vagas };
      })
      .filter((c) => c.vagas.length > 0);
  }, [concursos, termo, filtro, carreira, orgao]);

  const contagem = (f: Filtro) =>
    concursos.filter((c) => noFiltro(c.vagas[0]?.orgaoId, carreira, orgao)).filter((c) => (f === "com-simulado" ? c.vagas.some((v) => v.simulados.length > 0) : f === "aberto" ? c.situacao === "aberto" : true)).length;

  const vagaSalva = salvo ? itens.find((i) => i.id === salvo) : undefined;

  return (
    <div className="flex flex-col gap-5">
      {vagaSalva && (
        <Link
          href={`/simulados?cargo=${encodeURIComponent(vagaSalva.id)}`}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent bg-accent-soft p-4 hover:brightness-110"
        >
          <span className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold tracking-[0.06em] text-accent-text uppercase">Sua última escolha</span>
            <span className="font-semibold">
              {vagaSalva.orgaoCurto} · {vagaSalva.cargo}
            </span>
          </span>
          <span className="text-sm font-medium text-accent-text">Ver simulados →</span>
        </Link>
      )}

      {carreiras.length > 0 && (
        <MenuCarreiras
          carreiras={carreiras}
          resumo={resumo}
          carreira={carreiraId}
          orgao={orgao}
          aoTrocarCarreira={(id) => {
            setCarreiraId(id);
            setOrgao(null);
          }}
          aoEscolherOrgao={setOrgao}
        />
      )}

      <div className="flex flex-col gap-3">
        <input
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Ex.: Polícia Civil, Cebraspe, PE, Escrivão"
          aria-label="Buscar edital ou vaga"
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
                {rotulo} <span className="text-xs tabular-nums">({contagem(v)})</span>
              </button>
            ))}
          </div>
          {exemplo && <span className="ml-auto text-[13px] text-muted">dados de exemplo</span>}
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
        {visiveis.map((c) => (
          <Cartao key={c.chave} className="flex flex-col gap-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-xs tracking-[0.06em] text-muted uppercase">{[c.banca, c.uf].filter(Boolean).join(" · ")}</span>
                <h2 className="text-base font-semibold">{c.orgao}</h2>
              </div>
              <span className="flex-none whitespace-nowrap">
                {c.situacao === "aberto" ? (
                  <Etiqueta tom="ok">EDITAL ABERTO</Etiqueta>
                ) : c.situacao === "previsto" ? (
                  <Etiqueta tom="warn">PREVISTO</Etiqueta>
                ) : null}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Qual vaga você quer?</span>
              <ul className="flex flex-col gap-2">
                {c.vagas.map((v) => {
                  const qtd = v.simulados.length;
                  const marcada = v.id === salvo;
                  return (
                    <li key={v.id}>
                      <Link
                        href={`/simulados?cargo=${encodeURIComponent(v.id)}`}
                        onClick={() => lembrar(v.id)}
                        className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 ${marcada ? "border-accent bg-accent-soft" : "border-line hover:border-muted"}`}
                      >
                        <span className="flex flex-col gap-0.5">
                          <span className="text-[15px] font-medium">{v.cargo}</span>
                          <span className="text-[13px] text-muted">Prova: {v.dataProva}</span>
                        </span>
                        <span className="flex flex-none items-center gap-2 text-[13px] text-muted">
                          {qtd > 0 ? (
                            <span className="tabular-nums">
                              {qtd} {qtd === 1 ? "simulado" : "simulados"}
                            </span>
                          ) : (
                            <span>Em breve</span>
                          )}
                          <span aria-hidden className="text-fg">→</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Cartao>
        ))}
      </div>
      {visiveis.length === 0 &&
        (orgaoEscolhido && !termo.trim() && filtro === "todos" ? (
          <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
            Ainda não temos edital da <strong className="text-fg">{orgaoEscolhido.sigla}</strong> ({orgaoEscolhido.nome}). Quando
            sair, ele aparece aqui.
          </p>
        ) : (
          <p className="text-muted">Nenhum edital com esse filtro. Tente outra palavra.</p>
        ))}
    </div>
  );
}
