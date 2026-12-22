import { redirect } from "next/navigation";
import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { SiteFooter } from "@/components/site-header";
import { IconeRefazer, IconeResultado } from "@/components/icones";
import { BotaoLink, Cartao, Container } from "@/components/ui";
import { formatarPreco, type Edital, type Simulado } from "@/lib/dados";
import { SeletorConcurso } from "./concurso";
import { dadosDeExemplo, dadosDoBanco, tempoCurto } from "./dados";

export const metadata: Metadata = { title: "Área do aluno" };

/** Único botão preenchido da tela: a ação principal. */
const PRINCIPAL =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-fg px-5 py-2.5 text-center text-base font-semibold text-bg transition-opacity hover:opacity-90";

function diasAte(e: Edital | undefined) {
  const m = e?.dataProva.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const dias = Math.ceil((Date.UTC(+m[3], +m[2] - 1, +m[1]) - Date.now()) / 86_400_000);
  return dias >= 0 ? { dias, curta: `${m[1]}/${m[2]}`, longa: e!.dataProva } : null;
}

const dataCurta = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

type Passo = { id: string; titulo: string; estado: "feito" | "pronto" | "venda"; nota?: number; preco?: number };

async function Conteudo() {
  await io(); // a contagem de dias usa o relógio: sempre por requisição
  const banco = await dadosDoBanco();
  const d = banco ?? dadosDeExemplo();
  const opcoes = d.editais.map((e) => ({ id: e.id, rotulo: `${e.orgaoCurto} · ${e.cargo}` }));
  const edital = d.editais.find((e) => e.id === d.cargoAlvo);

  // Aluno novo de verdade (nada escolhido, nada entregue): entrada guiada.
  if (!edital && !d.cargoAlvo && d.entregas.length === 0 && d.editais.length > 0 && banco) redirect("/comecar");
  if (!edital)
    return (
      <>
        <Cartao className="flex flex-col gap-4 p-6 sm:p-8">
          <p className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Comece por aqui</p>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[36px]">Para qual concurso você está estudando?</h1>
          <p className="text-base text-muted">O painel se monta em volta dele: prova, banca, simulados e a sua evolução.</p>
          <SeletorConcurso opcoes={opcoes} atual={null} />
        </Cartao>
      </>
    );

  const porId = new Map(d.todos.map((s) => [s.id, s]));
  const doConcurso = edital.simulados.map((id) => porId.get(id)).filter((s): s is Simulado => s != null);
  const meusIds = new Set(d.meus.map((m) => m.chave));
  const notaDe = new Map<string, number>();
  d.entregas.forEach((e) => notaDe.set(e.simuladoId, e.nota));
  const passos: Passo[] = doConcurso.map((s) => ({
    id: s.id,
    titulo: s.titulo,
    estado: notaDe.has(s.id) ? "feito" : meusIds.has(s.id) ? "pronto" : "venda",
    nota: notaDe.get(s.id),
    preco: s.preco,
  }));
  const idsConcurso = new Set(doConcurso.map((s) => s.id));
  const notas = d.entregas.filter((e) => idsConcurso.has(e.simuladoId));
  const ultima = notas.at(-1);
  const anterior = notas.at(-2);
  const pronto = passos.find((p) => p.estado === "pronto");
  const venda = passos.find((p) => p.estado === "venda");
  const prazo = diasAte(edital);
  const base = doConcurso[0];
  const questoes = base?.materias.reduce((t, m) => t + m.questoes, 0) ?? 0;
  const exemplo = d.simuladoExemplo;

  // Frase e botões, conforme a situação.
  let titulo: React.ReactNode;
  let principal: { texto: string; href: string };
  let secundario: { texto: string; href: string } | null = null;
  let detalhe: string | null = null;
  if (!ultima) {
    if (pronto) {
      titulo = `${pronto.titulo} está pronto.`;
      principal = { texto: `Começar ${pronto.titulo}`, href: `/simulados/${pronto.id}` };
    } else if (exemplo) {
      titulo = "Descubra seu nível em 1 hora.";
      principal = { texto: "Fazer o teste grátis", href: `/simulados/${exemplo.id}` };
      detalhe = "Teste de carreiras policiais com correção na hora e desempenho por matéria.";
      if (venda) secundario = { texto: `Ver simulados da ${edital.orgaoCurto}`, href: `/simulados?cargo=${edital.id}` };
    } else if (venda) {
      titulo = `Comece pelo ${venda.titulo}.`;
      principal = { texto: `Comprar ${venda.titulo}${venda.preco != null ? ` · ${formatarPreco(venda.preco)}` : ""}`, href: `/comprar?simulado=${venda.id}` };
    } else {
      titulo = `Ainda não temos simulado para ${edital.cargo}.`;
      principal = { texto: "Ver outros concursos", href: "/simulados" };
    }
  } else {
    const n = <span className="text-grafico-texto">{ultima.nota}%</span>;
    const linha1 = !anterior ? (
      <>Sua nota: {n}.</>
    ) : ultima.nota > anterior.nota ? (
      <>Você subiu para {n}.</>
    ) : ultima.nota < anterior.nota ? (
      <>Sua nota foi para {n}.</>
    ) : (
      <>Você manteve {n}.</>
    );
    const prox = pronto ?? venda;
    titulo = (
      <>
        {linha1}
        <br />
        {prox ? `Próximo: ${prox.titulo}.` : "Você fez todos deste concurso."}
      </>
    );
    const ultimoSim = porId.get(ultima.simuladoId);
    if (pronto) principal = { texto: `Começar ${pronto.titulo}`, href: `/simulados/${pronto.id}` };
    else if (venda)
      principal = { texto: `Comprar ${venda.titulo}${venda.preco != null ? ` · ${formatarPreco(venda.preco)}` : ""}`, href: `/comprar?simulado=${venda.id}` };
    else principal = { texto: `Refazer o ${ultimoSim?.titulo ?? "simulado"}`, href: `/simulados/${ultima.simuladoId}` };
    if (prox && ultimoSim) secundario = { texto: `Refazer o ${ultimoSim.titulo}`, href: `/simulados/${ultima.simuladoId}` };
    // Matéria mais fraca, quando o próximo simulado cobra ela.
    const fraca = [...d.porMateria].sort((a, b) => a.pct - b.pct)[0];
    const qtd = fraca && prox ? porId.get(prox.id)?.materias.find((m) => m.nome === fraca.nome)?.questoes : undefined;
    if (fraca && qtd) detalhe = `${fraca.nome} ainda segura sua nota: ${fraca.pct}% de acertos. O ${prox!.titulo} traz ${qtd} questões dela.`;
    else if (!prox) detalhe = "Refazer ajuda a fixar o que você errou. Avisamos quando sair simulado novo.";
  }

  // Trilha: no máximo 4 passos de largura igual (sem rolagem); o aluno novo começa pelo teste grátis.
  type Etapa = { id: string; titulo: string; sub: string; estado: "feito" | "pronto" | "venda" | "prova" | "mais"; numero?: number; rotulo?: string; atual?: boolean };
  const proximoId = (pronto ?? venda)?.id;
  const etapas: Etapa[] = [
    ...(!ultima && exemplo ? [{ id: exemplo.id, titulo: "Teste grátis", sub: "grátis", estado: "pronto" as const, atual: true }] : []),
    ...passos.map((p) => ({
      id: p.id,
      titulo: p.titulo,
      estado: p.estado,
      sub: p.estado === "feito" ? `${p.nota}%` : p.estado === "pronto" ? "liberado" : p.preco != null ? formatarPreco(p.preco) : "",
      atual: !(!ultima && exemplo) && p.id === proximoId,
    })),
  ].map((e, i) => ({ ...e, numero: i + 1 }));
  const MAX = 3;
  const sobra = etapas.length - MAX;
  const trilha: Etapa[] = [
    ...etapas.slice(0, sobra > 0 ? MAX - 1 : MAX),
    ...(sobra > 0 ? [{ id: "mais", titulo: "", sub: "", estado: "mais" as const, rotulo: `+${sobra + 1}` }] : []),
    { id: "prova", titulo: "Prova", sub: prazo ? prazo.curta : "a definir", estado: "prova" as const },
  ];

  const novoNoConcurso = !ultima && !passos.some((p) => p.estado === "pronto");

  // Lista: simulados do concurso que o aluno tem, mais o teste grátis se já fez.
  const lista = d.meus.filter((m) => idsConcurso.has(m.chave) || porId.get(m.chave)?.exemplo);
  const tempos = d.porMateria.filter((m) => m.tempoMedioSeg != null);
  const tempoMedio = tempos.length ? tempos.reduce((t, m) => t + m.tempoMedioSeg!, 0) / tempos.length : null;
  const maisLenta = [...tempos].sort((a, b) => b.tempoMedioSeg! - a.tempoMedioSeg!)[0];

  return (
    <>
      {/* Certame */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-14 flex-none items-center justify-center rounded-xl border border-line bg-surface text-sm font-bold sm:size-16">
            {edital.orgaoCurto}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-[32px]">
              {edital.orgaoCurto} · {edital.cargo}
            </h1>
            <p className="text-sm text-muted tabular-nums sm:text-base">
              {[
                prazo ? `Prova em ${prazo.longa}` : "Prova sem data marcada",
                edital.banca,
                questoes ? `${questoes} questões` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
        <SeletorConcurso opcoes={opcoes} atual={d.cargoAlvo} compacto />
      </div>

      {/* Jornada */}
      <Cartao className="flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-xs font-medium tracking-[0.08em] text-muted uppercase tabular-nums">
            {prazo ? (prazo.dias === 0 ? "A prova é hoje" : `Faltam ${prazo.dias} ${prazo.dias === 1 ? "dia" : "dias"}`) : "Prova sem data marcada"}
          </p>
          <h2 className="text-[28px] leading-[1.1] font-bold tracking-tight sm:text-[40px]">{titulo}</h2>
          {detalhe && <p className="text-base text-muted">{detalhe}</p>}
          <div className="mt-1 flex flex-col gap-3 sm:flex-row">
            <Link href={principal.href} className={PRINCIPAL}>
              {principal.texto} <span aria-hidden="true">→</span>
            </Link>
            {secundario && (
              <BotaoLink href={secundario.href} variante="secundario" tamanho="lg">
                {secundario.texto}
              </BotaoLink>
            )}
          </div>
        </div>
        {trilha.length > 0 && (
          <ol className="flex min-w-0 items-start lg:w-[46%]">
            {trilha.map((p, i) => (
              <li key={p.id} className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                <div className="flex w-full items-center">
                  <span className={`h-0.5 flex-1 ${i === 0 ? "invisible" : p.estado === "feito" ? "bg-grafico" : "bg-line"}`} />
                  <span
                    className={`flex size-9 flex-none items-center justify-center rounded-full text-sm font-semibold tabular-nums ${
                      p.estado === "prova"
                        ? "border border-dashed border-muted text-muted"
                        : p.estado === "feito"
                          ? "bg-grafico text-white"
                          : p.atual
                            ? "border-2 border-fg"
                            : "border border-line text-muted"
                    }`}
                  >
                    {p.estado === "prova" ? "⚑" : p.estado === "feito" ? "✓" : p.estado === "mais" ? p.rotulo : p.numero}
                  </span>
                  <span className={`h-0.5 flex-1 ${i === trilha.length - 1 ? "invisible" : trilha[i + 1]?.estado === "feito" ? "bg-grafico" : "bg-line"}`} />
                </div>
                <span className="w-full truncate px-0.5 text-[11px] leading-tight sm:text-xs">
                  {p.estado === "mais" ? "mais" : p.titulo}
                  <br />
                  <span className="text-muted tabular-nums">{p.sub}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </Cartao>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {novoNoConcurso ? (
          <>
            <Cartao className="flex min-w-0 flex-col p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3">
                <h2 className="text-base font-semibold">Simulados da {edital.orgaoCurto}</h2>
                <Link href={`/simulados?cargo=${edital.id}`} className="text-sm text-muted hover:text-fg hover:underline">Ver todos</Link>
              </div>
              <ul>
                {exemplo && (
                  <li className="flex items-center gap-3 border-t border-line py-3">
                    <span className="min-w-0 flex-1 truncate">Teste grátis</span>
                    <span className="text-sm text-muted">grátis</span>
                    <BotaoLink href={`/simulados/${exemplo.id}`} tamanho="sm" variante="secundario">Fazer</BotaoLink>
                  </li>
                )}
                {passos.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 border-t border-line py-3">
                    <span className="min-w-0 flex-1 truncate">{p.titulo}</span>
                    {p.estado === "pronto" ? (
                      <BotaoLink href={`/simulados/${p.id}`} tamanho="sm" variante="secundario">Começar</BotaoLink>
                    ) : (
                      <>
                        {p.preco != null && <span className="text-sm text-muted tabular-nums">{formatarPreco(p.preco)}</span>}
                        <BotaoLink href={`/comprar?simulado=${p.id}`} tamanho="sm" variante="secundario">Comprar</BotaoLink>
                      </>
                    )}
                  </li>
                ))}
                {passos.length === 0 && <li className="border-t border-line pt-3 text-sm text-muted">Simulado em breve para este concurso.</li>}
              </ul>
            </Cartao>
            <Cartao className="flex min-w-0 flex-col gap-3 p-5 sm:p-6">
              <h2 className="text-base font-semibold">Como a prova é cobrada</h2>
              {base && base.materias.length > 0 ? (
                <ul className="flex flex-col">
                  {base.materias.map((m) => (
                    <li key={m.nome} className="flex justify-between gap-3 border-t border-line py-2.5 text-sm">
                      <span className="truncate">{m.nome}</span>
                      <span className="text-muted tabular-nums">{m.questoes} questões</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">As matérias aparecem quando o primeiro simulado deste concurso sair.</p>
              )}
            </Cartao>
          </>
        ) : (
          <>
        <Cartao className="flex min-w-0 flex-col p-5 sm:p-6">
          <div className="flex items-center justify-between pb-3">
            <h2 className="text-base font-semibold">Meus simulados</h2>
            <Link href="/painel/simulados" className="text-sm text-muted hover:text-fg hover:underline">Ver todos</Link>
          </div>
          {lista.length === 0 && <p className="border-t border-line pt-3 text-sm text-muted">Você ainda não tem simulados deste concurso.</p>}
          <ul>
            {lista.map((m) => {
              const e = [...d.entregas].reverse().find((x) => x.simuladoId === m.chave);
              const s = porId.get(m.chave);
              return (
                <li key={m.chave} className="flex items-center gap-3 border-t border-line py-3">
                  <span className="min-w-0 flex-1 truncate">{s?.exemplo ? "Teste grátis" : (s?.titulo ?? m.nome)}</span>
                  <span className="text-sm text-muted tabular-nums">{e ? `${e.nota}% · ${dataCurta(e.data)}` : m.meta}</span>
                  {e ? (
                    <>
                      <BotaoLink href={`/simulados/${m.chave}/resultado`} tamanho="sm" variante="secundario" icone={<IconeResultado />} title="Resultado">
                        Resultado
                      </BotaoLink>
                      <BotaoLink href={`/simulados/${m.chave}`} tamanho="sm" variante="secundario" icone={<IconeRefazer />} title="Refazer">
                        Refazer
                      </BotaoLink>
                    </>
                  ) : (
                    <BotaoLink href={m.href} tamanho="sm" variante="secundario">{m.acao}</BotaoLink>
                  )}
                </li>
              );
            })}
          </ul>
        </Cartao>
        <Cartao className="flex min-w-0 flex-col gap-3 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Desempenho</h2>
            <Link href="/painel/desempenho" className="text-sm text-muted hover:text-fg hover:underline">Detalhes</Link>
          </div>
          {d.porMateria.length === 0 ? (
            <p className="text-sm text-muted">Seus acertos por matéria aparecem depois do primeiro simulado.</p>
          ) : (
            <>
              {d.porMateria.slice(0, 5).map((m) => (
                <div key={m.nome} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{m.nome}</span>
                    <span className="tabular-nums">{m.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-md bg-line">
                    <div className="h-1.5 rounded-md bg-grafico" style={{ width: `${m.pct}%` }} />
                  </div>
                </div>
              ))}
              {tempoMedio != null && (
                <p className="text-sm text-muted tabular-nums">
                  Tempo médio {tempoCurto(tempoMedio)} por questão
                  {maisLenta && ` · ${maisLenta.nome} ${tempoCurto(maisLenta.tempoMedioSeg!)}`}
                </p>
              )}
            </>
          )}
        </Cartao>
          </>
        )}
      </div>
    </>
  );
}

export default function PainelPage() {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel" }]} />
      <main>
        <Container className="flex flex-col gap-6 pt-8 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
