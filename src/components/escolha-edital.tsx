"use client";

import { useEffect, useMemo, useState } from "react";
import { BotaoLink, Etiqueta } from "./ui";
import { RANKING_MINIMO, formatarPreco, type Edital, type Simulado } from "@/lib/dados";

const CHAVE = "totem:edital";

const SITUACAO: Record<Edital["situacao"], string> = {
  aberto: "edital aberto",
  previsto: "edital previsto",
  encerrado: "edital encerrado",
};

/**
 * Primeiro passo do site: o aluno diz para qual edital está estudando.
 * A escolha fica só no navegador; a conta do aluno não fica presa a um edital.
 * A lista vem do banco (lib/catalogo): concursos com simulado publicado ou marcados como visíveis.
 */
export function EscolhaEdital({
  editais,
  simulados: todos,
  precoAvulso,
}: {
  editais: Edital[];
  simulados: Simulado[];
  precoAvulso: number | null;
}) {
  const [busca, setBusca] = useState("");
  const [escolhido, setEscolhido] = useState<string>(editais[0]?.id ?? "");

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência só existe no navegador
      if (salvo && editais.some((e) => e.id === salvo)) setEscolhido(salvo);
    } catch {}
  }, [editais]);

  function escolher(id: string) {
    setEscolhido(id);
    try {
      localStorage.setItem(CHAVE, id);
    } catch {}
  }

  const lista = useMemo(() => {
    const t = busca
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "");
    if (!t) return editais;
    return editais.filter((e) =>
      [e.orgao, e.orgaoCurto, e.cargo, e.banca, e.uf]
        .join(" ")
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .includes(t),
    );
  }, [busca, editais]);

  const edital = editais.find((e) => e.id === escolhido) ?? editais[0];
  if (!edital)
    return (
      <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
        Estamos cadastrando os concursos. Volte em breve.
      </p>
    );
  const simulados = edital.simulados.map((id) => todos.find((s) => s.id === id)).filter((s) => s !== undefined);
  const gratis = simulados.find((s) => s.status === "gratis");
  const cortes = gratis?.cortes ?? simulados.find((s) => s.cortes)?.cortes ?? [];

  return (
    <div className="flex flex-wrap items-start gap-6">
      {/* Lista de editais */}
      <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-3">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">Para qual concurso você está estudando?</span>
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Busque por órgão, cargo, banca ou estado"
            className="w-full rounded-lg border border-line bg-surface px-3.5 py-3 text-[15px] text-fg placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </label>

        <fieldset className="flex max-h-[460px] flex-col gap-2 overflow-y-auto pr-1">
          <legend className="sr-only">Editais disponíveis</legend>
          {lista.map((e) => {
            const on = e.id === escolhido;
            const qtd = e.simulados.length;
            return (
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
                  <span className="font-mono text-[13px] text-muted">
                    {e.banca} · {e.uf} · {e.inscricoesAte ? `inscrições até ${e.inscricoesAte}` : SITUACAO[e.situacao]}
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
            );
          })}
          {lista.length === 0 && (
            <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
              Ainda não temos esse concurso.{" "}
              <a href="/entrar?cadastro=1" className="text-accent-text underline underline-offset-2">
                Crie sua conta e peça o seu
              </a>{" "}
              que a gente avisa quando sair.
            </p>
          )}
        </fieldset>
      </div>

      {/* Resumo do edital escolhido */}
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
            <BotaoLink href={`/entrar?cadastro=1&proximo=/simulados/${simulados[0].id}`} tamanho="lg">
              {gratis ? `Fazer o simulado grátis de ${edital.orgaoCurto}` : `Ver simulados de ${edital.orgaoCurto}`}
            </BotaoLink>
            <p className="font-mono text-xs text-muted">
              {gratis ? "1º simulado grátis · " : ""}
              {precoAvulso != null && `depois ${formatarPreco(precoAvulso)} cada · `}ranking a partir de{" "}
              {RANKING_MINIMO} participantes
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
    </div>
  );
}
