"use client";

import { Input } from "@/components/shadcn/input";
import { EtiquetaStatus } from "@/components/etiqueta-status";
import type { StatusCertame } from "@/lib/dados";
import { useMemo, useSyncExternalStore, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Botao } from "@/components/ui";
import { definirConcurso } from "../painel/acoes";
import { diasAte } from "@/lib/datas";
import { buscar, indice } from "@/lib/busca-concurso";

type Gratis = { id: string; titulo: string; questoes: number; duracaoMin: number } | null;
type Opcao = { id: string; orgaoCurto: string; orgao: string; orgaoId?: string; status?: StatusCertame; etiqueta?: string; situacao: "aberto" | "previsto" | "encerrado"; cargo: string; banca: string; uf: string; dataProva: string; temSimulado: boolean; gratis: Gratis };

function diasAteProva(data: string) {
  const dias = diasAte(data, Date.now());
  return dias != null && dias >= 0 ? dias : null;
}

/** Entrada guiada em 2 passos: escolher o concurso e ver o que ganha. Depois disso já são as telas do simulado. */
export function Entrada({ opcoes }: { opcoes: Opcao[] }) {
  const router = useRouter();
  const [passo, setPasso] = useState<1 | 2>(1);
  const [busca, setBusca] = useState("");
  // Quem escolheu um concurso na página inicial antes de criar a conta já chega com ele marcado.
  const salvo = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return localStorage.getItem("totem:edital");
      } catch {
        return null;
      }
    },
    () => null,
  );
  const [marcado, setEscolhido] = useState<string | null>(null);
  const escolhido = marcado ?? (salvo && opcoes.some((o) => o.id === salvo) ? salvo : null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const [dias, setDias] = useState<number | null>(null);

  // Mesma busca da página inicial: sigla, nome por extenso, cargo, estado, sem acento e com erro de digitação.
  const indices = useMemo(() => opcoes.map(indice), [opcoes]);
  const lista = useMemo(() => {
    const t = busca.trim();
    return t ? buscar(t, indices).map((i) => opcoes[i]) : opcoes.slice(0, 5);
  }, [busca, opcoes, indices]);
  const sel = opcoes.find((o) => o.id === escolhido);


  function continuar() {
    if (!escolhido) return;
    setErro(null);
    iniciar(async () => {
      const r = await definirConcurso(escolhido);
      if (r.erro) setErro(r.erro);
      else {
        setDias(sel ? diasAteProva(sel.dataProva) : null);
        setPasso(2);
      }
    });
  }

  return (
    <div className="flex w-full max-w-[520px] flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm text-muted">
          <span className="tabular-nums">Passo {passo} de 2</span>
          <Link href="/simulados" className="hover:text-fg hover:underline">Pular</Link>
        </div>
        <div className="grid grid-cols-2 gap-1.5" aria-hidden="true">
          {[1, 2].map((n) => (
            <span key={n} className={`h-1 rounded-full ${n <= passo ? "bg-grafico" : "bg-line"}`} />
          ))}
        </div>
      </div>

      {passo === 1 ? (
        <>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[28px] leading-tight font-bold tracking-tight">Para qual concurso você estuda?</h1>
            <p className="text-muted">Seu painel se monta em volta dele.</p>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="sr-only">Buscar concurso</span>
            <Input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Busque por órgão, cargo, banca ou estado"
              className="h-12 rounded-lg border border-line bg-surface px-3.5 text-base text-fg placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </label>
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Concursos</legend>
            {lista.map((o) => {
              const on = o.id === escolhido;
              return (
                <label
                  key={o.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 ${on ? "border-grafico bg-grafico/10" : "border-line bg-surface hover:border-muted"}`}
                >
                  <input type="radio" name="concurso" className="sr-only" checked={on} onChange={() => setEscolhido(o.id)} />
                  <span className="flex min-w-0 flex-col">
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="truncate font-semibold">
                        {o.orgaoCurto} · {o.cargo}
                      </span>
                      <EtiquetaStatus cargo={o} />
                    </span>
                    <span className="text-sm text-muted tabular-nums">
                      {[/^\d{2}\/\d{2}\/\d{4}$/.test(o.dataProva) ? `prova ${o.dataProva.slice(0, 5)}` : "prova a definir", o.banca || null, o.temSimulado ? null : "simulados em desenvolvimento"]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </label>
              );
            })}
            {lista.length === 0 && (
              <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
                Ainda não temos esse concurso. Escreva para contato@totemsimulados.com.br que a gente avisa quando chegar.
              </p>
            )}
          </fieldset>
          {erro && <p className="text-sm text-danger">{erro}</p>}
          <Botao tamanho="lg" onClick={continuar} disabled={!escolhido} carregando={salvando} className="w-full">
            Continuar
          </Botao>
        </>
      ) : (
        sel && (
          <>
            <div className="flex flex-col gap-1.5">
              <h1 className="text-[28px] leading-tight font-bold tracking-tight">Seu plano para a {sel.orgaoCurto}</h1>
              <p className="text-muted">
                {dias != null ? (
                  <>
                    Faltam <strong className="text-fg tabular-nums">{dias} dias</strong>.{" "}
                  </>
                ) : null}
                Veja o que você tem aqui:
              </p>
            </div>
            <ol className="flex flex-col rounded-xl border border-line bg-surface">
              {[
                `Simulados inéditos no estilo da ${sel.banca || "banca do edital"}`,
                "Cronômetro, como no dia da prova",
                "Nota, gabarito comentado e onde você erra",
                "Seu tempo em cada questão e por matéria",
              ].map((t, i) => (
                <li key={t} className="flex gap-3 border-t border-line p-4 first:border-t-0">
                  <span className="font-semibold text-grafico-texto tabular-nums">{i + 1}</span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
            {sel.gratis ? (
              <>
                <p className="text-sm text-muted">
                  Seu primeiro simulado é grátis: o {sel.gratis.titulo}, com {sel.gratis.questoes} questões ({Math.round(sel.gratis.duracaoMin / 60) || 1}h).
                </p>
                <Botao tamanho="lg" className="w-full" onClick={() => router.push(`/simulados/${sel.gratis!.id}`)}>
                  Fazer o {sel.gratis.titulo} grátis
                </Botao>
              </>
            ) : (
              <Botao tamanho="lg" className="w-full" onClick={() => router.push("/painel")}>
                Ir para o meu painel
              </Botao>
            )}
          </>
        )
      )}
    </div>
  );
}
