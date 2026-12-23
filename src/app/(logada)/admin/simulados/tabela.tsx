"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MenuCarreiras, carreiraInicial, noFiltro, resumirOrgaos } from "@/components/menu-carreiras";
import type { Carreira } from "@/lib/dados";
import { Cartao, Etiqueta, EtiquetaFase } from "@/components/ui";
import { useFormStatus } from "react-dom";
import { ConteudoBotao } from "@/components/ui";
import { alternarPublicacao } from "./acoes";

/** Publicar/Despublicar: trava e mostra carregamento até a ação terminar. */
function BotaoPublicar({ publicado }: { publicado: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className={`relative cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-wait ${publicado ? "border-line text-muted hover:border-warn hover:text-warn" : "border-accent text-accent-text hover:bg-accent hover:text-ink"}`}
    >
      <ConteudoBotao carregando={pending}>{publicado ? "Despublicar" : "Publicar"}</ConteudoBotao>
    </button>
  );
}

export type Linha = {
  id: string;
  titulo: string;
  publicado: boolean;
  gratis: boolean;
  fase: "pre-edital" | "pos-edital";
  exemplo: boolean;
  atualizado_em: string | null;
  cargos: { nome: string } | null;
  concursos: { orgao_curto: string | null; orgao_id: string | null } | null;
};

const data = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

const sem = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const seletor = "rounded-lg border border-line bg-bg px-3 py-2 text-sm";

/** Lista de simulados do admin, com busca e filtros. */
export function TabelaSimulados({ lista, carreiras = [] }: { lista: Linha[]; carreiras?: Carreira[] }) {
  // Mesmo filtro da página inicial: carreira → órgão. Sem carreira escolhida, mostra todos.
  const resumo = useMemo(
    () => resumirOrgaos(lista.map((s) => ({ orgaoId: s.concursos?.orgao_id ?? undefined, simulados: 1, aberto: false }))),
    [lista],
  );
  const [carreiraId, setCarreiraId] = useState(() => carreiraInicial(carreiras, resumo));
  const [todas, setTodas] = useState(false);
  const [orgao, setOrgao] = useState<string | null>(null);
  const carreira = carreiras.find((c) => c.id === carreiraId);
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("");
  const [tipo, setTipo] = useState("");
  const [fase, setFase] = useState("");
  const termo = sem(busca.trim());
  const filtrada = lista.filter(
    (s) =>
      (!termo ||
        sem(
          `${s.concursos?.orgao_curto ?? ""} ${s.cargos?.nome ?? ""} ${s.titulo} ${s.id}`,
        ).includes(termo)) &&
      (!situacao || (situacao === "publicado") === s.publicado) &&
      (!tipo || (tipo === "gratis") === s.gratis) &&
      (!fase || s.fase === fase) &&
      (todas || !carreira || noFiltro(s.concursos?.orgao_id ?? undefined, carreira, orgao)),
  );
  return (
    <>
      {carreiras.length > 0 && (
        <div className="flex flex-col gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} className="h-4 w-4" />
            Mostrar todas as carreiras
          </label>
          {!todas && (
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
        </div>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-[1_1_240px] flex-col gap-1.5 text-sm font-medium">
          Buscar simulado
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Órgão, cargo, título ou código"
            className={`${seletor} font-normal`}
          />
        </label>
        <select
          value={situacao}
          onChange={(e) => setSituacao(e.target.value)}
          aria-label="Situação"
          className={seletor}
        >
          <option value="">Publicados e rascunhos</option>
          <option value="publicado">Publicados</option>
          <option value="rascunho">Rascunhos</option>
        </select>
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          aria-label="Preço"
          className={seletor}
        >
          <option value="">Grátis e pagos</option>
          <option value="pago">Pagos</option>
          <option value="gratis">Grátis</option>
        </select>
        <select
          value={fase}
          onChange={(e) => setFase(e.target.value)}
          aria-label="Fase"
          className={seletor}
        >
          <option value="">Pré e pós-edital</option>
          <option value="pre-edital">Pré-edital</option>
          <option value="pos-edital">Pós-edital</option>
        </select>
      </div>
      <p className="-mt-3 text-sm text-muted tabular-nums">
        {filtrada.length} de {lista.length} simulados
      </p>
      <Cartao className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-2 font-medium">Simulado</th>
              <th className="px-4 py-2 font-medium">Situação</th>
              <th className="px-4 py-2 font-medium">Atualizado em</th>
              <th className="px-4 py-2 font-medium">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtrada.map((s) => (
              <tr
                key={s.id}
                className="border-b border-line transition-colors last:border-0 hover:bg-accent-soft"
              >
                <td className="px-4 py-2">
                  <span className="block">
                    {s.concursos?.orgao_curto} · {s.cargos?.nome} · {s.titulo}
                  </span>
                  <span className="text-xs text-muted">{s.id}</span>
                </td>
                <td className="px-4 py-2">
                  <span className="flex flex-wrap gap-1.5">
                    <Etiqueta tom={s.publicado ? "ok" : "warn"}>
                      {s.publicado ? "PUBLICADO" : "RASCUNHO"}
                    </Etiqueta>
                    <Etiqueta>{s.gratis ? "GRÁTIS" : "PAGO"}</Etiqueta>
                    <EtiquetaFase fase={s.fase} />
                    {s.exemplo && <Etiqueta tom="accent">EXEMPLO</Etiqueta>}
                  </span>
                </td>
                <td className="px-4 py-2 text-muted tabular-nums">
                  {s.atualizado_em
                    ? data.format(new Date(s.atualizado_em))
                    : "—"}
                </td>
                <td className="px-4 py-2">
                  <span className="flex items-center gap-3 whitespace-nowrap">
                    <form action={alternarPublicacao}>
                      <input type="hidden" name="id" value={s.id} />
                      <input
                        type="hidden"
                        name="publicar"
                        value={s.publicado ? "0" : "1"}
                      />
                      <BotaoPublicar publicado={s.publicado} />
                    </form>
                    <Link
                      href={`/admin/simulados/acessos?id=${encodeURIComponent(s.id)}`}
                      className="text-xs font-medium text-accent-text hover:underline"
                    >
                      Liberar / acessos
                    </Link>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Cartao>
    </>
  );
}
