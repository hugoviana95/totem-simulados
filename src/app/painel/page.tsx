import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { GraficoEvolucao } from "@/components/grafico-evolucao";
import { BotaoPdf } from "@/components/botao-pdf";
import { IconeComecar, IconeComprar, IconeRefazer, IconeResultado } from "@/components/icones";
import { BotaoLink, Cartao, Container } from "@/components/ui";

/** Ícone de cada ação da lista "Meus simulados" (no celular o botão mostra só o ícone). */
const ICONES: Record<string, React.ReactNode> = {
  "Ver resultado": <IconeResultado />,
  Refazer: <IconeRefazer />,
  "Começar": <IconeComecar />,
  Comprar: <IconeComprar />,
};
import { exigirUsuario } from "@/lib/auth";
import { cliente, simuladosDoBanco } from "@/lib/banco";
import { ALUNO_EXEMPLO, formatarPreco, getSimulado, type Simulado } from "@/lib/dados";
import { DestaqueExemplo } from "@/components/destaque-exemplo";
import { SiteFooter } from "@/components/site-header";

export const metadata: Metadata = { title: "Área do aluno" };

type ItemMeu = {
  chave: string;
  nome: string;
  meta: string;
  acao: string;
  href: string;
  primario: boolean;
  /** Segundo botão (ex.: refazer um simulado já entregue). */
  extra?: { acao: string; href: string };
  /** Download do caderno em PDF (só para quem tem acesso). */
  pdf?: string;
};

type DadosPainel = {
  nome: string;
  exemplo: boolean;
  ultima: { nota: number; variacao: number | null; rotulo: string } | null;
  feitos: { total: number; gratis: number; comprados: number };
  evolucao: { rotulo: string; nota: number }[];
  porMateria: { nome: string; pct: number; tempoMedioSeg: number | null }[];
  meus: ItemMeu[];
  /** Simulado de exemplo grátis, só enquanto o aluno ainda não o começou. */
  simuladoExemplo: Simulado | null;
  /** Simulados à venda que o aluno ainda não tem (os primeiros; o resto em /simulados). */
  disponiveis: Simulado[];
};

function dadosDeExemplo(): DadosPainel {
  const aluno = ALUNO_EXEMPLO;
  const ultimo = getSimulado(aluno.ultimoSimulado)!;
  return {
    nome: aluno.nome,
    exemplo: true,
    ultima: { nota: aluno.ultimaNota, variacao: aluno.variacao, rotulo: `${ultimo.concursoCurto} · ${ultimo.titulo}` },
    feitos: aluno.feitos,
    evolucao: aluno.evolucao,
    porMateria: aluno.porMateria.map((m, i) => ({ ...m, tempoMedioSeg: [95, 140, 110, 72, 88, 101, 79, 165, 150, 132][i] ?? null })),
    meus: [
      { chave: "1", nome: `${ultimo.titulo} · ${ultimo.concursoCurto}`, meta: `${aluno.ultimaNota}% de acertos`, acao: "Ver resultado", href: `/simulados/${ultimo.id}/resultado`, primario: false },
    ],
    simuladoExemplo: null,
    disponiveis: [],
  };
}

async function dadosDoBanco(): Promise<DadosPainel | null> {
  const db = await cliente();
  if (!db) return null;
  const usuario = await exigirUsuario("/painel");

  const [{ data: tentativas }, { data: acessos }, { data: materias }, simulados] = await Promise.all([
    db
      .from("tentativas")
      .select("id, simulado_id, entregue_em, nota")
      .eq("usuario_id", usuario.id)
      .order("iniciada_em"),
    db.from("acessos").select("simulado_id, origem").eq("usuario_id", usuario.id),
    db
      .from("desempenho_disciplinas")
      .select("disciplina, questoes, acertos, pct_acertos, tempo_medio_seg")
      .eq("usuario_id", usuario.id)
      .order("pct_acertos", { ascending: false }),
    simuladosDoBanco(db),
  ]);

  const porId = new Map(simulados.map((s) => [s.id, s]));
  const rotulo = (id: string) => {
    const s = porId.get(id);
    return s ? `${s.concursoCurto} · ${s.titulo}` : id;
  };
  const entregues = (tentativas ?? []).filter((t) => t.entregue_em) as { simulado_id: string; nota: number; entregue_em: string }[];
  const ultima = entregues.at(-1);
  const penultima = entregues.at(-2);
  const origem = new Map((acessos ?? []).map((a) => [a.simulado_id as string, a.origem as string]));
  const feitosIds = new Set(entregues.map((t) => t.simulado_id));

  // "Meus simulados" = os que o aluno já liberou, começou ou fez. O resto o aluno acha em /simulados.
  const comecados = new Set([...origem.keys(), ...(tentativas ?? []).map((t) => t.simulado_id as string)]);
  const meus: ItemMeu[] = simulados.filter((s) => comecados.has(s.id)).map((s) => {
    const nome = `${s.titulo} · ${s.concursoCurto}`;
    const ultimaDoSimulado = [...entregues].reverse().find((t) => t.simulado_id === s.id);
    if (ultimaDoSimulado)
      return {
        chave: s.id,
        nome,
        meta: `${Math.round(Number(ultimaDoSimulado.nota))}% de acertos`,
        acao: "Ver resultado",
        href: `/simulados/${s.id}/resultado`,
        primario: false,
        extra: { acao: "Refazer", href: `/simulados/${s.id}` },
        pdf: `/simulados/${s.id}/pdf`,
      };
    if (origem.has(s.id) || s.status === "gratis")
      return { chave: s.id, nome, meta: s.status === "gratis" ? "grátis" : "liberado", acao: "Começar", href: `/simulados/${s.id}`, primario: true, pdf: `/simulados/${s.id}/pdf` };
    return { chave: s.id, nome, meta: formatarPreco(s.preco ?? null), acao: "Comprar", href: `/comprar?simulado=${s.id}`, primario: false };
  });

  return {
    nome: usuario.nome || usuario.email,
    exemplo: false,
    ultima: ultima
      ? {
          nota: Math.round(Number(ultima.nota)),
          variacao: penultima ? Math.round(Number(ultima.nota) - Number(penultima.nota)) : null,
          rotulo: rotulo(ultima.simulado_id),
        }
      : null,
    feitos: {
      total: feitosIds.size,
      gratis: [...feitosIds].filter((id) => origem.get(id) === "gratis").length,
      comprados: [...feitosIds].filter((id) => origem.get(id) === "compra").length,
    },
    evolucao: entregues.slice(-8).map((t, i) => ({ rotulo: `${i + 1}º`, nota: Math.round(Number(t.nota)) })),
    porMateria: ((materias ?? []) as { disciplina: string; pct_acertos: number; tempo_medio_seg: number | null }[]).map((m) => ({
      nome: m.disciplina,
      pct: Math.round(Number(m.pct_acertos)),
      tempoMedioSeg: m.tempo_medio_seg == null ? null : Number(m.tempo_medio_seg),
    })),
    meus,
    simuladoExemplo: simulados.find((s) => s.exemplo && !comecados.has(s.id)) ?? null,
    disponiveis: simulados.filter((s) => !s.exemplo && !comecados.has(s.id) && s.status !== "em-breve").slice(0, 5),
  };
}

function tempoCurto(seg: number) {
  const s = Math.round(seg);
  return s >= 60 ? `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, "0")}s` : `${s}s`;
}

async function Conteudo() {
  const d = (await dadosDoBanco()) ?? dadosDeExemplo();
  // Tempo médio por questão, da matéria mais demorada para a mais rápida.
  const tempos = d.porMateria
    .filter((m) => m.tempoMedioSeg != null)
    .map((m) => ({ nome: m.nome, seg: m.tempoMedioSeg! }))
    .sort((x, y) => y.seg - x.seg);
  const maiorTempo = Math.max(1, ...tempos.map((t) => t.seg));
  // Aluno novo: ainda não entregou nenhum simulado.
  const novo = d.feitos.total === 0 && d.evolucao.length === 0;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[32px] font-bold tracking-tight">Olá, {d.nome}</h1>
        {d.exemplo && <span className="font-mono text-sm text-muted">dados de exemplo</span>}
      </div>

      {novo && <h2 className="-mb-2 text-xl font-semibold">Comece por aqui</h2>}
      {d.simuladoExemplo && <DestaqueExemplo simulado={d.simuladoExemplo} />}

      {(!novo || d.meus.length > 0) && (
      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-6 py-4">
          <h2 className="text-base font-semibold">Meus simulados</h2>
          <Link href="/simulados" className="text-sm font-medium text-accent-text hover:underline">
            Buscar todos os simulados →
          </Link>
        </div>
        {d.meus.length === 0 && (
          <p className="border-t border-line px-6 py-4 text-sm text-muted">
            Você ainda não começou nenhum simulado.{" "}
            <Link href="/simulados" className="font-medium text-accent-text hover:underline">
              Escolha um simulado
            </Link>
            .
          </p>
        )}
        <ul>
          {d.meus.map((e) => (
            <li key={e.chave} className="flex items-center gap-3 border-t border-line px-4 py-3 transition-colors hover:bg-accent-soft sm:px-6">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
                <span className="truncate text-base sm:flex-1">{e.nome}</span>
                <span className="text-sm text-muted tabular-nums">{e.meta}</span>
              </div>
              {e.pdf && <BotaoPdf href={e.pdf} />}
              {e.extra && (
                <BotaoLink href={e.extra.href} tamanho="sm" icone={ICONES[e.extra.acao]} title={e.extra.acao}>
                  {e.extra.acao}
                </BotaoLink>
              )}
              <BotaoLink href={e.href} tamanho="sm" icone={ICONES[e.acao]} title={e.acao}>
                {e.acao}
              </BotaoLink>
            </li>
          ))}
        </ul>
      </section>
      )}

      {d.disponiveis.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <h2 className="text-base font-semibold">Simulados disponíveis</h2>
            <Link href="/simulados" className="text-sm font-medium text-accent-text hover:underline">
              Ver todos →
            </Link>
          </div>
          <ul>
            {d.disponiveis.map((s) => (
              <li key={s.id} className="flex items-center gap-3 border-t border-line px-4 py-3 transition-colors hover:bg-accent-soft sm:px-6">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
                  <span className="truncate text-base sm:flex-1">{`${s.titulo} · ${s.concursoCurto}`}</span>
                  <span className="text-sm text-muted tabular-nums">
                    {s.banca}
                    {s.preco != null && ` · ${formatarPreco(s.preco)}`}
                  </span>
                </div>
                <BotaoLink href={`/comprar?simulado=${s.id}`} tamanho="sm" icone={ICONES.Comprar} title="Comprar">
                  Comprar
                </BotaoLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Desempenho por último; quem ainda não entregou nenhum simulado não vê gráficos vazios. */}
      {!novo && (
        <>
          <h2 className="-mb-2 text-xl font-semibold">Seu desempenho</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <Cartao className="flex flex-col gap-1.5 p-5">
          <span className="text-sm text-muted">Última nota</span>
          <span className="text-4xl font-bold tracking-[-0.03em] tabular-nums">{d.ultima ? `${d.ultima.nota}%` : "—"}</span>
          <span className="font-mono text-sm text-muted">
            {d.ultima ? (
              <>
                {d.ultima.variacao != null && (
                  <span className={d.ultima.variacao >= 0 ? "text-ok" : "text-warn"}>
                    {d.ultima.variacao >= 0 ? "▲" : "▼"} {Math.abs(d.ultima.variacao)} pts ·{" "}
                  </span>
                )}
                {d.ultima.rotulo}
              </>
            ) : (
              "faça seu primeiro simulado"
            )}
          </span>
        </Cartao>
        <Cartao className="flex flex-col gap-1.5 p-5">
          <span className="text-sm text-muted">Simulados feitos</span>
          <span className="text-4xl font-bold tracking-[-0.03em] tabular-nums">{d.feitos.total}</span>
          <span className="font-mono text-sm text-muted">
            {d.feitos.gratis} grátis · {d.feitos.comprados} comprados
          </span>
        </Cartao>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
        <Cartao className="flex min-w-0 flex-col gap-4 p-6 md:col-span-2 lg:col-span-1">
          <h2 className="text-base font-semibold">Evolução da nota</h2>
          {d.evolucao.length > 0 ? (
            <GraficoEvolucao pontos={d.evolucao} />
          ) : (
            <p className="text-sm text-muted">O gráfico aparece quando você entregar o primeiro simulado.</p>
          )}
        </Cartao>
        <Cartao className="flex min-w-0 flex-col gap-4 p-6">
          <h2 className="text-base font-semibold">Acertos por matéria</h2>
          {d.porMateria.length === 0 && <p className="text-sm text-muted">Sem simulados entregues ainda.</p>}
          <div className="rolagem -mr-3 flex max-h-[232px] flex-col gap-4 overflow-y-auto pr-3">
            {d.porMateria.map((m) => (
              <div key={m.nome} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>{m.nome}</span>
                  <span className="font-mono">{m.pct}%</span>
                </div>
                <div className="h-1.5 rounded-md bg-line">
                  <div className="h-1.5 rounded-md bg-grafico" style={{ width: `${m.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Cartao>
        <Cartao className="flex min-w-0 flex-col gap-4 p-6">
          <h2 className="text-base font-semibold">Tempo médio por questão</h2>
          {tempos.length === 0 && <p className="text-sm text-muted">Sem tempo registrado ainda.</p>}
          <div className="rolagem -mr-3 flex max-h-[232px] flex-col gap-4 overflow-y-auto pr-3">
            {tempos.map((m) => (
              <div key={m.nome} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span>{m.nome}</span>
                  <span className="font-mono">{tempoCurto(m.seg)}</span>
                </div>
                <div className="h-1.5 rounded-md bg-line">
                  <div className="h-1.5 rounded-md bg-grafico" style={{ width: `${(m.seg / maiorTempo) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Cartao>
      </div>
        </>
      )}
    </>
  );
}

export default function PainelPage() {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel" }]} />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
