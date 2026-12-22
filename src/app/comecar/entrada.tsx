"use client";

import { useMemo, useSyncExternalStore, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Botao } from "@/components/ui";
import { definirConcurso } from "../painel/acoes";

type Opcao = { id: string; orgaoCurto: string; cargo: string; banca: string; uf: string; dataProva: string; temSimulado: boolean };
type Exemplo = { id: string; questoes: number; duracaoMin: number } | null;

const normalizar = (t: string) => t.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

function diasAte(data: string) {
  const m = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const dias = Math.ceil((Date.UTC(+m[3], +m[2] - 1, +m[1]) - Date.now()) / 86_400_000);
  return dias >= 0 ? dias : null;
}

/** Passos 1 e 2 da entrada guiada. O passo 3 (antes de começar) e o 4 (resultado) são as telas do simulado. */
export function Entrada({ opcoes, exemplo }: { opcoes: Opcao[]; exemplo: Exemplo }) {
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

  const lista = useMemo(() => {
    const t = normalizar(busca.trim());
    const todos = t ? opcoes.filter((o) => normalizar(`${o.orgaoCurto} ${o.cargo} ${o.banca} ${o.uf}`).includes(t)) : opcoes;
    return t ? todos : todos.slice(0, 5);
  }, [busca, opcoes]);
  const sel = opcoes.find((o) => o.id === escolhido);


  function continuar() {
    if (!escolhido) return;
    setErro(null);
    iniciar(async () => {
      const r = await definirConcurso(escolhido);
      if (r.erro) setErro(r.erro);
      else {
        setDias(sel ? diasAte(sel.dataProva) : null);
        setPasso(2);
      }
    });
  }

  return (
    <div className="flex w-full max-w-[520px] flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm text-muted">
          <span className="tabular-nums">Passo {passo} de 5</span>
          <Link href="/simulados" className="hover:text-fg hover:underline">Pular</Link>
        </div>
        <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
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
            <input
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
                  <span className="flex size-11 flex-none items-center justify-center rounded-lg border border-line text-[11px] font-bold">{o.orgaoCurto}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold">
                      {o.orgaoCurto} · {o.cargo}
                    </span>
                    <span className="text-sm text-muted tabular-nums">
                      {[o.dataProva !== "a definir" ? `prova ${o.dataProva.slice(0, 5)}` : "prova a definir", o.banca || null, o.temSimulado ? null : "simulado em breve"]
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
            {exemplo ? (
              <>
                <p className="text-sm text-muted">
                  Comece com um teste grátis de {exemplo.questoes} questões ({Math.round(exemplo.duracaoMin / 60) || 1}h), de carreiras policiais.
                </p>
                <Botao tamanho="lg" className="w-full" onClick={() => router.push(`/simulados/${exemplo.id}`)}>
                  Fazer o teste grátis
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
