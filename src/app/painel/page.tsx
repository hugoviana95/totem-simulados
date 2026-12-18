import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { GraficoEvolucao } from "@/components/grafico-evolucao";
import { BotaoLink, Cartao, Container, Etiqueta } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { cliente, simuladosDoBanco } from "@/lib/banco";
import { catalogo } from "@/lib/catalogo";
import { ALUNO_EXEMPLO, SIMULADOS, formatarPreco, getSimulado } from "@/lib/dados";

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
};

/** Concurso/cargo com simulados que o aluno ainda não começou (ou com simulado em breve). */
type GrupoDisponivel = {
  chave: string;
  titulo: string;
  detalhe: string;
  aberto: boolean;
  simulados: { chave: string; nome: string; meta: string; acao: string; href: string; gratis: boolean }[];
};

type DadosPainel = {
  nome: string;
  exemplo: boolean;
  ultima: { nota: number; variacao: number | null; rotulo: string } | null;
  feitos: { total: number; gratis: number; comprados: number };
  evolucao: { rotulo: string; nota: number }[];
  porMateria: { nome: string; pct: number; tempoMedioSeg: number | null }[];
  meus: ItemMeu[];
  disponiveis: GrupoDisponivel[];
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
    disponiveis: [
      {
        chave: "gm",
        titulo: "GM Campinas · Guarda Municipal",
        detalhe: "Vunesp · prova em 21/03/2027",
        aberto: true,
        simulados: [
          { chave: "g2", nome: "Simulado 2", meta: formatarPreco(SIMULADOS[2].preco ?? null), acao: "Comprar", href: `/simulados/${SIMULADOS[2].id}`, gratis: false },
        ],
      },
      { chave: "pm", titulo: "PM SP · Soldado", detalhe: "Vunesp · prova em 28/02/2027", aberto: true, simulados: [] },
    ],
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
  const { editais } = await catalogo();

  const porId = new Map(simulados.map((s) => [s.id, s]));
  const rotulo = (id: string) => {
    const s = porId.get(id);
    return s ? `${s.concursoCurto} · ${s.titulo}` : id;
  };
  const entregues = (tentativas ?? []).filter((t) => t.entregue_em) as { simulado_id: string; nota: number; entregue_em: string }[];
  const emAndamento = new Set((tentativas ?? []).filter((t) => !t.entregue_em).map((t) => t.simulado_id as string));
  const ultima = entregues.at(-1);
  const penultima = entregues.at(-2);
  const origem = new Map((acessos ?? []).map((a) => [a.simulado_id as string, a.origem as string]));
  const feitosIds = new Set(entregues.map((t) => t.simulado_id));

  // "Meus simulados" = os que o aluno já liberou, começou ou fez. O resto vai para "Simulados disponíveis".
  const comecados = new Set([...origem.keys(), ...(tentativas ?? []).map((t) => t.simulado_id as string)]);
  const meus: ItemMeu[] = simulados.filter((s) => comecados.has(s.id)).map((s) => {
    const nome = `${s.titulo} · ${s.concursoCurto}`;
    const ultimaDoSimulado = [...entregues].reverse().find((t) => t.simulado_id === s.id);
    if (emAndamento.has(s.id))
      return { chave: s.id, nome, meta: "em andamento", acao: "Continuar", href: `/simulados/${s.id}`, primario: true };
    if (ultimaDoSimulado)
      return {
        chave: s.id,
        nome,
        meta: `${Math.round(Number(ultimaDoSimulado.nota))}% de acertos`,
        acao: "Ver resultado",
        href: `/simulados/${s.id}/resultado`,
        primario: false,
        extra: { acao: "Refazer", href: `/simulados/${s.id}` },
      };
    if (origem.has(s.id) || s.status === "gratis")
      return { chave: s.id, nome, meta: s.status === "gratis" ? "grátis" : "liberado", acao: "Começar", href: `/simulados/${s.id}`, primario: true };
    return { chave: s.id, nome, meta: formatarPreco(s.preco ?? null), acao: "Comprar", href: `/simulados/${s.id}`, primario: false };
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
    disponiveis: editais
      .map((e): GrupoDisponivel => ({
        chave: e.id,
        titulo: `${e.orgaoCurto} · ${e.cargo}`,
        detalhe: [e.banca, e.dataProva !== "a definir" ? `prova em ${e.dataProva}` : null].filter(Boolean).join(" · "),
        aberto: e.situacao === "aberto",
        simulados: e.simulados
          .filter((id) => !comecados.has(id))
          .map((id) => porId.get(id))
          .filter((s) => s != null)
          .map((s) => ({
            chave: s.id,
            nome: s.titulo,
            meta: s.status === "gratis" ? "grátis" : formatarPreco(s.preco ?? null),
            acao: s.status === "gratis" ? "Começar" : "Comprar",
            href: `/simulados/${s.id}`,
            gratis: s.status === "gratis",
          })),
      }))
      // Some quem já começou todos os simulados do cargo (eles estão em "Meus simulados").
      .filter((g, i) => g.simulados.length > 0 || editais[i].simulados.length === 0),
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

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[32px] font-bold tracking-tight">Olá, {d.nome}</h1>
        {d.exemplo && <span className="font-mono text-[13px] text-muted">dados de exemplo</span>}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        <Cartao className="flex flex-col gap-1.5 p-5">
          <span className="text-[13px] text-muted">Última nota</span>
          <span className="text-4xl font-bold tracking-[-0.03em] tabular-nums">{d.ultima ? `${d.ultima.nota}%` : "—"}</span>
          <span className="font-mono text-[13px] text-muted">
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
          <span className="text-[13px] text-muted">Simulados feitos</span>
          <span className="text-4xl font-bold tracking-[-0.03em] tabular-nums">{d.feitos.total}</span>
          <span className="font-mono text-[13px] text-muted">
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
                  <div className="h-1.5 rounded-md bg-accent" style={{ width: `${m.pct}%` }} />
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
                  <div className="h-1.5 rounded-md bg-accent" style={{ width: `${(m.seg / maiorTempo) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Cartao>
      </div>

      <section className="overflow-hidden rounded-xl border border-line">
        <h2 className="bg-surface px-6 py-4 text-base font-semibold">Meus simulados</h2>
        {d.meus.length === 0 && (
          <p className="border-t border-line px-6 py-4 text-sm text-muted">
            Você ainda não começou nenhum simulado. Escolha um em &quot;Simulados disponíveis&quot;.
          </p>
        )}
        <ul>
          {d.meus.map((e) => (
            <li key={e.chave} className="flex flex-wrap items-center gap-4 border-t border-line px-6 py-4">
              <span className="flex-[1_1_260px] text-[15px]">{e.nome}</span>
              <span className="font-mono text-[13px] text-muted">{e.meta}</span>
              {e.extra && <BotaoLink href={e.extra.href} variante="fantasma">{e.extra.acao}</BotaoLink>}
              <BotaoLink href={e.href} variante={e.primario ? "primario" : "secundario"}>{e.acao}</BotaoLink>
            </li>
          ))}
        </ul>
      </section>

      {d.disponiveis.length > 0 && (
        <section className="flex flex-col gap-4" aria-labelledby="disponiveis">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 id="disponiveis" className="text-xl font-semibold">Simulados disponíveis</h2>
              <p className="text-sm text-muted">Outros concursos e simulados que você pode fazer.</p>
            </div>
            <Link href="/simulados" className="text-sm font-medium text-accent-text hover:underline">
              Buscar todos os simulados →
            </Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
            {d.disponiveis.map((g) => (
              <Cartao key={g.chave} className="flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-semibold">{g.titulo}</h3>
                    <span className="font-mono text-[13px] text-muted">{g.detalhe}</span>
                  </div>
                  {g.aberto && (
                    <span className="flex-none whitespace-nowrap">
                      <Etiqueta tom="ok">EDITAL ABERTO</Etiqueta>
                    </span>
                  )}
                </div>
                {g.simulados.length > 0 ? (
                  <ul className="flex flex-col gap-2">
                    {g.simulados.map((s) => (
                      <li key={s.chave} className="flex items-center justify-between gap-3 border-t border-line pt-3">
                        <span className="text-[15px]">
                          {s.nome} <span className="font-mono text-[13px] text-muted">· {s.meta}</span>
                        </span>
                        <BotaoLink href={s.href} variante={s.gratis ? "primario" : "secundario"}>{s.acao}</BotaoLink>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="border-t border-line pt-3 text-sm text-muted">Simulado em breve.</p>
                )}
              </Cartao>
            ))}
          </div>
        </section>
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
          <Suspense fallback={<p className="text-sm text-muted">Carregando...</p>}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
