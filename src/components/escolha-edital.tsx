"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { buscar, indice } from "@/lib/busca-concurso";
import { MenuCarreiras, carreiraInicial, noFiltro, resumirOrgaos } from "./menu-carreiras";
import { BotaoLink, Etiqueta } from "./ui";
import { RANKING_MINIMO, RANKING_VISIVEL, formatarPreco, type Carreira, type Edital, type Simulado } from "@/lib/dados";

const CHAVE = "totem:edital";

const SITUACAO: Record<Edital["situacao"], string> = {
  aberto: "edital aberto",
  previsto: "pré-edital",
  encerrado: "edital encerrado",
};

/**
 * Primeiro passo do site: o aluno diz para qual edital está estudando.
 * A escolha fica só no navegador; a conta do aluno não fica presa a um edital.
 * A lista vem do banco (lib/catalogo): concursos com simulado publicado ou marcados como visíveis.
 */
const PEDIDO = `mailto:contato@totemsimulados.com.br?subject=${encodeURIComponent("Pedido de inclusão de concurso")}&body=${encodeURIComponent("Olá! Gostaria que o Totem tivesse simulados para:\n\nÓrgão:\nCargo:\nEstado:\n")}`;

export function EscolhaEdital({
  editais,
  carreiras = [],
  simulados: todos,
  precoAvulso,
  direto = false,
}: {
  editais: Edital[];
  carreiras?: Carreira[];
  simulados: Simulado[];
  precoAvulso: number | null;
  /** Página inicial: cada concurso é um link para a página dele (/prova/<cargo>), sem o quadro de resumo. */
  direto?: boolean;
}) {
  const [busca, setBusca] = useState("");
  const [escolhido, setEscolhido] = useState<string>(editais[0]?.id ?? "");

  // Menu de carreiras: carreira aberta e órgão escolhido (null = todos os órgãos da carreira).
  const resumo = useMemo(
    () => resumirOrgaos(editais.map((e) => ({ orgaoId: e.orgaoId, simulados: e.simulados.length, aberto: e.situacao === "aberto" }))),
    [editais],
  );
  const [carreiraId, setCarreiraId] = useState(() => carreiraInicial(carreiras, resumo, editais[0]?.orgaoId));
  const [orgao, setOrgao] = useState<string | null>(null);
  const carreira = carreiras.find((c) => c.id === carreiraId);
  const orgaoEscolhido = carreira?.orgaos.find((o) => o.id === orgao);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE);
      const e = salvo ? editais.find((x) => x.id === salvo) : undefined;
      if (e) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência só existe no navegador
        setEscolhido(e.id);
        setCarreiraId(carreiraInicial(carreiras, resumo, e.orgaoId));
      }
    } catch {}
  }, [editais, carreiras, resumo]);

  /** Troca a carreira ou o órgão e já escolhe o primeiro edital que ficou na lista. */
  function filtrar(novaCarreira: string, novoOrgao: string | null) {
    setCarreiraId(novaCarreira);
    setOrgao(novoOrgao);
    const c = carreiras.find((x) => x.id === novaCarreira);
    const primeiro = editais.find((e) => noFiltro(e.orgaoId, c, novoOrgao));
    if (primeiro) setEscolhido(primeiro.id);
  }

  function escolher(id: string) {
    setEscolhido(id);
    try {
      localStorage.setItem(CHAVE, id);
    } catch {}
  }

  const indices = useMemo(() => editais.map((e) => indice(e)), [editais]);
  // Com busca, procura em todos os concursos (sigla, nome, estado, carreira, erros de digitação); sem busca, o filtro escolhido.
  const lista = useMemo(() => {
    const t = busca.trim();
    if (t) return buscar(t, indices).map((i) => editais[i]);
    return editais.filter((e) => noFiltro(e.orgaoId, carreira, orgao));
  }, [busca, editais, indices, carreira, orgao]);

  // Sem busca, mostra só os 4 primeiros (prova mais próxima), mais o escolhido se ficou de fora.
  // Assim a página inicial não cresce com o catálogo; o resto aparece na busca e na página Simulados.
  const DESTAQUES = 4;
  const visiveis = busca.trim()
    ? lista
    : lista.filter((e, i) => i < DESTAQUES || e.id === escolhido);
  const escondidos = lista.length - visiveis.length;

  const edital = editais.find((e) => e.id === escolhido) ?? editais[0];
  if (!edital)
    return (
      <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
        Estamos cadastrando os concursos. Volte em breve.
      </p>
    );
  const simulados = edital.simulados.map((id) => todos.find((s) => s.id === id)).filter((s) => s !== undefined);
  // O grátis do site é só o simulado de exemplo (fora desta lista): aqui todos aparecem como pagos.
  const cortes = simulados.find((s) => s.cortes)?.cortes ?? [];

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-bold tracking-tight">Para qual concurso você está estudando?</h2>
      {carreiras.length > 0 && (
        <MenuCarreiras
          carreiras={carreiras}
          resumo={resumo}
          carreira={carreiraId}
          orgao={orgao}
          aoTrocarCarreira={(id) => filtrar(id, null)}
          aoEscolherOrgao={(id) => filtrar(carreiraId, id)}
        />
      )}
    <div className="flex flex-wrap items-start gap-6">
      {/* Lista de editais */}
      <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-3">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">Buscar concurso</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Busque por órgão, cargo, banca ou estado"
            className="w-full rounded-lg border border-line bg-surface px-3.5 py-3 text-base text-fg placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </label>

        <fieldset className="flex max-h-[460px] flex-col gap-2 overflow-y-auto pr-1">
          <legend className="sr-only">Editais disponíveis</legend>
          {visiveis.map((e) => {
            const on = e.id === escolhido;
            const qtd = e.simulados.length;
            return (
              direto ? (
                <Link key={e.id} href={`/prova/${e.id}`} className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 hover:border-muted">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-semibold">
                    {e.orgaoCurto} · {e.cargo}
                  </span>
                  <span className="font-mono text-sm text-muted">
                    {[e.banca, e.uf, e.inscricoesAte ? `inscrições até ${e.inscricoesAte}` : SITUACAO[e.situacao]].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {qtd > 0 ? (
                  <span className="flex-none font-mono text-xs text-muted">
                    {qtd} {qtd === 1 ? "simulado" : "simulados"}
                  </span>
                ) : (
                  <Etiqueta tom="warn">SIMULADO EM BREVE</Etiqueta>
                )}
              </Link>
              ) : (
              <label
                key={e.id}
                className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 ${on ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-muted"}`}
              >
                <input
                  type="radio"
                  name="edital"
                  value={e.id}
                  checked={on}
                  onChange={() => escolher(e.id)}
                  className="h-4 w-4 flex-none accent-[var(--accent)]"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-semibold">
                    {e.orgaoCurto} · {e.cargo}
                  </span>
                  <span className="font-mono text-sm text-muted">
                    {[e.banca, e.uf, e.inscricoesAte ? `inscrições até ${e.inscricoesAte}` : SITUACAO[e.situacao]].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {qtd > 0 ? (
                  <span className="flex-none font-mono text-xs text-muted">
                    {qtd} {qtd === 1 ? "simulado" : "simulados"}
                  </span>
                ) : (
                  <Etiqueta tom="warn">SIMULADO EM BREVE</Etiqueta>
                )}
              </label>
              )
            );
          })}
          {escondidos > 0 && (
            <p className="px-1 text-sm text-muted">
              Mais {escondidos} {escondidos === 1 ? "concurso" : "concursos"}: use a busca acima.
            </p>
          )}
          {lista.length === 0 && (
            <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
              {orgaoEscolhido && !busca.trim() ? (
                <>
                  Ainda não temos edital da <strong className="text-fg">{orgaoEscolhido.sigla}</strong> ({orgaoEscolhido.nome}).{" "}
                </>
              ) : (
                "Ainda não temos esse concurso. "
              )}
              <a href={PEDIDO} className="text-fg underline underline-offset-2">
                Solicite a inclusão
              </a>{" "}
              que a gente avisa quando sair.
            </p>
          )}
        </fieldset>
        <a href={PEDIDO} className="self-start px-1 text-sm text-muted underline underline-offset-2 hover:text-fg">
          Não achou seu concurso? Solicite a inclusão
        </a>
      </div>

      {/* Resumo do edital escolhido */}
      {!direto && (
      <section
        aria-live="polite"
        aria-label={`Resumo: ${edital.orgao}, ${edital.cargo}`}
        className="flex min-w-0 flex-[1_1_380px] flex-col gap-5 rounded-[14px] border border-line bg-surface p-6"
      >
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs tracking-[0.08em] text-accent-text uppercase">
            {edital.banca} · {edital.uf}
          </span>
          <h2 className="text-2xl leading-tight font-bold tracking-tight">
            {edital.orgao}
            <br />
            <span className="text-muted">{edital.cargo}</span>
          </h2>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted">Prova</dt>
            <dd className="font-mono">{edital.dataProva}</dd>
          </div>
          {edital.inscricoesAte && (
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted">Inscrições até</dt>
              <dd className="font-mono">{edital.inscricoesAte}</dd>
            </div>
          )}
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted">Simulados</dt>
            <dd className="font-mono">{simulados.length > 0 ? simulados.length : "em breve"}</dd>
          </div>
          <div className="col-span-2 flex flex-col gap-0.5">
            <dt className="text-muted">Formato</dt>
            <dd>{edital.formato}</dd>
          </div>
          {cortes.length > 0 && (
            <div className="col-span-2 flex flex-col gap-0.5">
              <dt className="text-muted">Nota de corte da objetiva nas últimas provas</dt>
              <dd className="font-mono">
                {cortes
                  .map((c) => `${c.ano}: ${c.nota.toLocaleString("pt-BR")}/${c.maximo}`)
                  .join(" · ")}
              </dd>
            </div>
          )}
        </dl>

        {simulados.length > 0 ? (
          <div className="flex flex-col gap-3">
            <BotaoLink href={`/prova/${edital.id}`} tamanho="lg">
              {`Ver simulados de ${edital.orgaoCurto}`}
            </BotaoLink>
            <a href={`/concursos/${edital.id}`} className="text-sm text-muted underline hover:text-fg">
              Ver matérias e nota de corte deste concurso
            </a>
            <p className="font-mono text-xs text-muted">
              {precoAvulso != null && `${formatarPreco(precoAvulso)} cada`}
              {RANKING_VISIVEL && ` · ranking a partir de ${RANKING_MINIMO} participantes`}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <BotaoLink href="/entrar?cadastro=1" variante="secundario" tamanho="lg">
              Avise-me quando sair
            </BotaoLink>
            <p className="font-mono text-xs text-muted">Crie a conta agora e receba o aviso do 1º simulado.</p>
          </div>
        )}
      </section>
      )}
    </div>
    </div>
  );
}
