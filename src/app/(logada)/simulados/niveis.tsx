import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BotaoLink, Cartao, Etiqueta } from "@/components/ui";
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

/** Bandeira do estado do órgão (public/bandeiras, domínio público); órgão federal usa a do Brasil. */
function Bandeira({ uf, className = "", tamanho = 64 }: { uf: string; className?: string; tamanho?: number }) {
  return (
    <Image
      src={`/bandeiras/${uf ? uf.toLowerCase() : "br"}.svg`}
      alt=""
      width={tamanho}
      height={Math.round((tamanho * 7) / 10)}
      unoptimized
      className={`object-cover ${className}`}
    />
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

/** Até 9 órgãos para mostrar as bandeiras na barra: primeiro os com simulado ou edital aberto. */
function destaques(c: Carreira, resumo: Map<string, Resumo>) {
  const peso = (id: string) => ((resumo.get(id)?.simulados ?? 0) > 0 ? 2 : resumo.get(id)?.aberto ? 1 : 0);
  return [...c.orgaos].sort((a, b) => peso(b.id) - peso(a.id)).slice(0, 9);
}

/** Banners das carreiras (enviados pelo Hugo, 1072×130). Carreira sem banner usa o ícone. */
const BANNERS: Record<string, string> = {
  pm: "/carreiras/pm.png",
  bombeiros: "/carreiras/bombeiros.png",
  pc: "/carreiras/pc.png",
  penal: "/carreiras/penal.png",
  pf: "/carreiras/pf.png",
  prf: "/carreiras/prf.png",
};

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
        const banner = BANNERS[c.id];
        return (
          <li key={c.id}>
            <Link
              href={href}
              className="group relative isolate flex items-center gap-4 overflow-hidden rounded-2xl border border-line bg-surface p-3.5 pr-5 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-lg hover:shadow-accent/10 sm:gap-6 sm:p-4 sm:pr-6"
            >
              {banner ? (
                <>
                  <Image src={banner} alt="" fill sizes="(min-width: 1024px) 1000px, 100vw" className="object-cover object-left transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-black/0 via-black/45 to-black/70" />
                  {/* Espaço da foto, à esquerda */}
                  <span aria-hidden="true" className="h-20 w-24 flex-none sm:h-24 sm:w-44" />
                </>
              ) : (
                <>
                  {/* Marca d'água com a mesma imagem, ao fundo */}
                  <ImagemCarreira
                    id={c.id}
                    className="pointer-events-none absolute -right-6 -bottom-10 h-44 w-44 text-accent opacity-[0.07] transition-transform group-hover:-rotate-6"
                  />
                  <span className="relative flex h-20 w-20 flex-none items-center justify-center rounded-xl border border-line bg-bg text-fg sm:h-24 sm:w-24">
                    <ImagemCarreira id={c.id} className="h-10 w-10 sm:h-12 sm:w-12" />
                  </span>
                </>
              )}
              <span className={`relative flex min-w-0 flex-1 flex-col gap-1.5 ${banner ? "text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]" : ""}`}>
                <span className="text-xl font-bold tracking-tight sm:text-xl">{c.nome}</span>
                <span className={`text-sm tabular-nums ${banner ? "text-white/80" : "text-muted"}`}>
                  {unico ? unico.nome : plural(c.orgaos.length, "órgão", "órgãos")}
                  {comSimulado > 0 && ` · ${comSimulado} com simulado`}
                  {abertos > 0 && ` · ${plural(abertos, "edital aberto", "editais abertos")}`}
                </span>
                {!unico && (
                  <span className="mt-0.5 hidden items-center sm:flex" aria-hidden="true">
                    {destaques(c, resumo).map((o) => (
                      <Bandeira key={o.id} uf={o.uf} tamanho={24} className="-mr-1.5 h-[17px] w-6 rounded-[3px] ring-2 ring-surface" />
                    ))}
                    {c.orgaos.length > 9 && <span className="ml-3 text-xs text-muted">+{c.orgaos.length - 9}</span>}
                  </span>
                )}
              </span>
              <span
                aria-hidden="true"
                className="relative flex h-10 w-10 flex-none items-center justify-center rounded-full border border-line bg-surface text-muted transition group-hover:border-accent group-hover:bg-accent group-hover:text-ink"
              >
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
  const ativo = (id: string) => {
    const r = resumo.get(id);
    return (r?.simulados ?? 0) > 0 || !!r?.aberto;
  };
  const ativos = carreira.orgaos.filter((o) => ativo(o.id));
  const outros = carreira.orgaos.filter((o) => !ativo(o.id));
  const cartao = (o: Carreira["orgaos"][number]) => {
          const r = resumo.get(o.id);
          const qtd = r?.simulados ?? 0;
          return (
            <Link
              key={o.id}
              href={`/simulados?orgao=${o.id}`}
              title={o.nome}
              className={`group flex flex-col overflow-hidden rounded-xl border bg-surface transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/20 border-line hover:border-muted`}
            >
              <span className="relative block aspect-[10/7] w-full overflow-hidden border-b border-line bg-line">
                <Bandeira
                  uf={o.uf}
                  tamanho={240}
                  className={`h-full w-full transition duration-300 group-hover:scale-105 ${qtd > 0 || r?.aberto ? "" : "opacity-50 grayscale group-hover:opacity-100 group-hover:grayscale-0"}`}
                />
                {qtd > 0 && (
                  <span className="absolute top-2 right-2 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-ink tabular-nums shadow">
                    {plural(qtd, "simulado", "simulados")}
                  </span>
                )}
              </span>
              <span className="flex flex-col gap-0.5 p-3.5">
                <span className="text-base font-bold">{o.sigla}</span>
                <span className="line-clamp-2 text-xs leading-snug text-muted">{o.nome}</span>
                <span className={`mt-1.5 text-xs font-medium ${qtd > 0 ? "text-accent-text" : r?.aberto ? "text-ok" : "text-muted"}`}>
                  {qtd > 0 ? "Ver simulados →" : r?.aberto ? "Edital aberto" : "Sem edital"}
                </span>
              </span>
            </Link>
          );
  };
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[32px] leading-tight font-bold tracking-tight">{carreira.nome}</h1>
          <p className="text-muted">Escolha o órgão.</p>
        </div>
      </div>
      {ativos.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">{ativos.map(cartao)}</div>
      ) : (
        <p className="text-muted">Ainda não há simulados nem editais abertos nesta carreira.</p>
      )}
      {outros.length > 0 && (
        <details className="group/todos flex flex-col gap-4">
          <summary className="w-fit cursor-pointer list-none rounded-lg border border-botao-borda bg-botao px-3 py-2 text-sm font-medium text-fg hover:bg-botao-hover hover:text-fg">
            <span className="group-open/todos:hidden">Ver todos os órgãos ({outros.length} sem edital)</span>
            <span className="hidden group-open/todos:inline">Esconder órgãos sem edital</span>
          </summary>
          <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">{outros.map(cartao)}</div>
        </details>
      )}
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
          <Bandeira uf={orgao.uf} tamanho={80} className="h-14 w-20 flex-none rounded-lg border border-line" />
          <div className="flex flex-col gap-0.5">
            <h1 className="text-[32px] leading-tight font-bold tracking-tight">{orgao.sigla}</h1>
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
                <h2 className="text-xl font-semibold">{v.cargo}</h2>
                <span className="text-sm text-muted">Prova: {v.dataProva}</span>
              </div>
              <div className="flex flex-col items-end gap-2">
                {v.situacao === "aberto" ? (
                  <Etiqueta tom="ok">EDITAL ABERTO</Etiqueta>
                ) : v.situacao === "previsto" ? (
                  <Etiqueta tom="warn">PREVISTO</Etiqueta>
                ) : null}
                {/* Grava o concurso na conta e abre o painel montado com ele. */}
                <BotaoLink href={`/comecar/${v.id}`} prefetch={false} tamanho="sm">
                  Estudar para este concurso
                </BotaoLink>
              </div>
            </Cartao>
            <ListaSimulados simulados={v.simulados} />
          </section>
        ))
      )}
    </div>
  );
}
