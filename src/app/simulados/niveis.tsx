import Link from "next/link";
import type { ReactNode } from "react";
import { Cartao, Etiqueta } from "@/components/ui";
import type { ItemBusca } from "@/lib/busca-simulados";
import type { Carreira } from "@/lib/dados";
import { ListaSimulados } from "./vaga";

/**
 * Imagem de cada carreira: desenhos próprios e genéricos (nada de brasão ou logo oficial).
 * Traço de 24×24, como os outros ícones do site.
 */
const IMAGENS: Record<string, ReactNode> = {
  // Escudo com estrela
  pm: (
    <>
      <path d="M12 2.5 4 5.5v6c0 5 3.4 8.8 8 10 4.6-1.2 8-5 8-10v-6l-8-3Z" />
      <path d="m12 7.8 1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4L12 7.8Z" />
    </>
  ),
  // Chama
  bombeiros: (
    <>
      <path d="M12 2.5c3.2 3.4 6 6.6 6 11a6 6 0 0 1-12 0c0-2.6 1.2-4.4 2.6-5.7.2 1.9 1 3.1 2.3 3.6-.6-3.1.1-6.1 1.1-8.9Z" />
      <path d="M12 21.5a2.5 2.5 0 0 1-2.5-2.5c0-1.5 1.2-2.6 2.5-4.2 1.3 1.6 2.5 2.7 2.5 4.2a2.5 2.5 0 0 1-2.5 2.5Z" />
    </>
  ),
  // Lupa (investigação)
  pc: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 6 6M8 10.5a2.5 2.5 0 0 1 2.5-2.5" />
    </>
  ),
  // Grade
  penal: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M8.5 3.5v17M12 3.5v17M15.5 3.5v17M3.5 9h17" />
    </>
  ),
  // Distintivo com estrela
  pf: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m12 6.5 1.6 3.4 3.7.5-2.7 2.6.7 3.7L12 15l-3.3 1.7.7-3.7-2.7-2.6 3.7-.5L12 6.5Z" />
    </>
  ),
  // Estrada
  prf: <path d="M9 3 5 21M15 3l4 18M12 4v2.5M12 10v3M12 16.5V20" />,
};

function ImagemCarreira({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {IMAGENS[id] ?? IMAGENS.pm}
    </svg>
  );
}

type Resumo = { simulados: number; aberto: boolean; editais: number };

/** Por órgão: quantos simulados, quantas vagas e se há edital aberto. */
export function resumoPorOrgao(itens: ItemBusca[]) {
  const mapa = new Map<string, Resumo>();
  for (const i of itens) {
    if (!i.orgaoId) continue;
    const r = mapa.get(i.orgaoId) ?? { simulados: 0, aberto: false, editais: 0 };
    mapa.set(i.orgaoId, {
      simulados: r.simulados + i.simulados.length,
      aberto: r.aberto || i.situacao === "aberto",
      editais: r.editais + 1,
    });
  }
  return mapa;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Nível 1: uma barra por carreira, com a imagem dela. Leva à página da carreira. */
export function BarrasCarreiras({ carreiras, resumo }: { carreiras: Carreira[]; resumo: Map<string, Resumo> }) {
  return (
    <ul className="flex flex-col gap-3">
      {carreiras.map((c) => {
        const comSimulado = c.orgaos.filter((o) => (resumo.get(o.id)?.simulados ?? 0) > 0).length;
        const abertos = c.orgaos.filter((o) => resumo.get(o.id)?.aberto).length;
        const unico = c.orgaos.length === 1 ? c.orgaos[0] : null;
        // Carreira de um órgão só (PF, PRF): a barra vai direto para a página do órgão.
        const href = unico ? `/simulados?orgao=${unico.id}` : `/simulados?carreira=${c.id}`;
        return (
          <li key={c.id}>
            <Link
              href={href}
              className="group flex items-stretch overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-accent"
            >
              <span className="flex w-24 flex-none items-center justify-center bg-accent-soft text-accent-text sm:w-32">
                <ImagemCarreira id={c.id} className="h-11 w-11 transition-transform group-hover:scale-110 sm:h-14 sm:w-14" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-5 py-5">
                <span className="text-lg font-semibold">{c.nome}</span>
                <span className="text-[13px] text-muted tabular-nums">
                  {unico ? unico.nome : plural(c.orgaos.length, "órgão", "órgãos")}
                  {comSimulado > 0 && ` · ${plural(comSimulado, "com simulado", "com simulado")}`}
                  {abertos > 0 && ` · ${plural(abertos, "edital aberto", "editais abertos")}`}
                </span>
              </span>
              <span aria-hidden="true" className="flex items-center pr-5 text-xl text-muted group-hover:text-fg">
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Nível 2: blocos com os órgãos da carreira (um por estado). Cada bloco leva aos simulados do órgão. */
export function BlocosOrgaos({ carreira, resumo }: { carreira: Carreira; resumo: Map<string, Resumo> }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 flex-none items-center justify-center rounded-xl bg-accent-soft text-accent-text">
          <ImagemCarreira id={carreira.id} className="h-8 w-8" />
        </span>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[28px] font-bold tracking-tight">{carreira.nome}</h1>
          <p className="text-muted">Escolha o órgão.</p>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {carreira.orgaos.map((o) => {
          const r = resumo.get(o.id);
          const qtd = r?.simulados ?? 0;
          const estilo =
            qtd > 0 ? "border-accent/60 hover:border-accent" : r?.aberto ? "hover:border-muted" : "opacity-60 hover:opacity-100";
          return (
            <Link
              key={o.id}
              href={`/simulados?orgao=${o.id}`}
              title={o.nome}
              className={`flex flex-col gap-1 rounded-xl border border-line bg-surface p-4 transition ${estilo}`}
            >
              <span className="text-lg font-bold">{o.sigla}</span>
              <span className="line-clamp-2 text-[12px] leading-snug text-muted">{o.nome}</span>
              <span className={`mt-1 text-[12px] font-medium ${qtd > 0 ? "text-accent-text" : r?.aberto ? "text-ok" : "text-muted"}`}>
                {qtd > 0 ? plural(qtd, "simulado", "simulados") : r?.aberto ? "edital aberto" : "sem edital"}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/** Nível 3: os simulados do órgão, separados por edital e vaga. */
export function SimuladosDoOrgao({
  orgao,
  carreira,
  itens,
}: {
  orgao: Carreira["orgaos"][number];
  carreira?: Carreira;
  itens: ItemBusca[];
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-4">
          {carreira && (
            <span className="flex h-14 w-14 flex-none items-center justify-center rounded-xl bg-accent-soft text-accent-text">
              <ImagemCarreira id={carreira.id} className="h-8 w-8" />
            </span>
          )}
          <div className="flex flex-col gap-0.5">
            <h1 className="text-[28px] font-bold tracking-tight">{orgao.sigla}</h1>
            <p className="text-muted">{orgao.nome}</p>
          </div>
        </div>
        {carreira && carreira.orgaos.length > 1 && (
          <Link href={`/simulados?carreira=${carreira.id}`} className="text-sm font-medium text-accent-text hover:underline">
            Trocar órgão
          </Link>
        )}
      </div>

      {itens.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
          Ainda não temos edital da <strong className="text-fg">{orgao.sigla}</strong>. Quando sair, os simulados aparecem aqui.
        </p>
      ) : (
        itens.map((v) => (
          <section key={v.id} className="flex flex-col gap-3" aria-label={`${v.orgaoCurto} · ${v.cargo}`}>
            <Cartao className="flex flex-wrap items-start justify-between gap-3 p-5">
              <div className="flex flex-col gap-1">
                <span className="text-xs tracking-[0.06em] text-muted uppercase">{[v.banca, v.uf].filter(Boolean).join(" · ")}</span>
                <h2 className="text-lg font-semibold">{v.cargo}</h2>
                <span className="text-sm text-muted">Prova: {v.dataProva}</span>
              </div>
              {v.situacao === "aberto" ? (
                <Etiqueta tom="ok">EDITAL ABERTO</Etiqueta>
              ) : v.situacao === "previsto" ? (
                <Etiqueta tom="warn">PREVISTO</Etiqueta>
              ) : null}
            </Cartao>
            <ListaSimulados simulados={v.simulados} />
          </section>
        ))
      )}
    </div>
  );
}
