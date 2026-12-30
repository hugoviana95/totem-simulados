import { diasAte } from "@/lib/datas";
import { redirect } from "next/navigation";
import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { IconeRefazer, IconeResultado } from "@/components/icones";
import { BotaoLink, Cartao } from "@/components/ui";
import { Badge } from "@/components/shadcn/badge";
import { Card } from "@/components/shadcn/card";
import { Separator } from "@/components/shadcn/separator";
import { minimoDoCargo } from "@/lib/guias";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { formatarPreco, type Edital, type Simulado } from "@/lib/dados";
import { SeletorConcurso } from "./concurso";
import { OfertaPacote } from "@/components/oferta-pacote";
import { dadosDeExemplo, dadosDoBanco, tempoCurto } from "./dados";

export const metadata: Metadata = { title: "Área do aluno" };

/** Único botão preenchido da tela: a ação principal. */
const PRINCIPAL =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-fg px-[22px] py-2.5 text-center text-base sm:whitespace-nowrap font-semibold text-bg transition-[opacity,transform] duration-150 active:scale-[.97] [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-88";

const agora = () => Date.now();

function prazoDaProva(e: Edital | undefined) {
  const m = e?.dataProva.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const dias = e ? diasAte(e.dataProva, agora()) : null;
  return m && dias != null && dias >= 0 ? { dias, curta: `${m[1]}/${m[2]}`, longa: e!.dataProva } : null;
}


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
    estado: notaDe.has(s.id) ? "feito" : meusIds.has(s.id) || d.primeiroGratis.includes(s.id) ? "pronto" : "venda",
    nota: notaDe.get(s.id),
    preco: s.preco,
  }));
  const idsConcurso = new Set(doConcurso.map((s) => s.id));
  const notas = d.entregas.filter((e) => idsConcurso.has(e.simuladoId));
  const ultima = notas.at(-1);
  const anterior = notas.at(-2);
  const pronto = passos.find((p) => p.estado === "pronto");
  const venda = passos.find((p) => p.estado === "venda");
  const prazo = prazoDaProva(edital);
  const gratis = doConcurso.find((s) => d.primeiroGratis.includes(s.id)) ?? null;

  const prox = pronto ?? venda;
  const [minimo, pendentes] = await Promise.all([minimoDoCargo(edital.id), revisoesHoje(edital.id)]);
  const mm = minimo?.match(/^(\d+(?:,\d+)?) de (\d+)$/);
  const minPts = mm ? Number(mm[1].replace(",", ".")) : null;
  const minMax = mm ? Number(mm[2]) : null;
  const primeiroNome = d.nome.split(" ")[0];

  // Título, etiqueta e o único botão preenchido, conforme a situação.
  let titulo: string;
  let alvo: Passo | null = null;
  let principal: { texto: string; href: string };
  if (!ultima && gratis) {
    titulo = "Seu primeiro simulado está pronto.";
    alvo = passos.find((p) => p.id === gratis.id) ?? null;
    principal = { texto: `Começar o ${gratis.titulo} grátis`, href: `/simulados/${gratis.id}` };
  } else if (prox) {
    titulo = `Próximo: ${prox.titulo}.`;
    alvo = prox;
    principal =
      prox.estado === "pronto"
        ? { texto: `Começar o ${prox.titulo}`, href: `/simulados/${prox.id}` }
        : { texto: `Liberar o ${prox.titulo}${prox.preco != null ? ` · ${formatarPreco(prox.preco)}` : ""}`, href: `/comprar?simulado=${prox.id}` };
  } else if (ultima) {
    const ultimoSim = porId.get(ultima.simuladoId);
    titulo = "Você fez todos deste concurso.";
    principal = { texto: `Refazer o ${ultimoSim?.titulo ?? "simulado"}`, href: `/simulados/${ultima.simuladoId}` };
  } else {
    titulo = `Ainda não temos simulado para ${edital.cargo}.`;
    principal = { texto: "Ver outros concursos", href: "/simulados" };
  }
  const simAlvo = alvo ? porId.get(alvo.id) : null;
  const qAlvo = simAlvo ? simAlvo.materias.reduce((t, m) => t + m.questoes, 0) : null;
  // Etiqueta só para quem ainda não fez simulado (depois, o número já está no título e o preço no botão).
  const etiqueta = alvo && !ultima
    ? `${alvo.titulo} · ${alvo.id === gratis?.id ? "grátis" : alvo.estado === "pronto" ? "comprado" : alvo.preco != null ? formatarPreco(alvo.preco) : ""}`.toUpperCase()
    : null;
  const estilo = edital.banca ? `no estilo ${edital.banca}` : "no estilo da banca";
  const subtitulo = !ultima && gratis ? "Descubra seu nível antes da prova." : qAlvo ? `${qAlvo} questões inéditas, ${estilo}.` : null;
  const frase =
    !ultima && gratis
      ? `${qAlvo} questões ${estilo}. Ao entregar, você vê a nota, o tempo por questão e seus erros.`
      : ultima
        ? alvo
          ? `Sua última nota foi ${ultima.pontos != null && ultima.max ? `${ultima.pontos.toLocaleString("pt-BR")} de ${ultima.max}` : `${ultima.nota}%`}. Veja o quanto ela sobe.`
          : "Refazer ajuda a fixar o que você errou. Avisamos quando sair simulado novo."
        : null;

  // Trilha: todos os simulados do cargo e a prova. A linha vai do centro do 1º círculo ao centro do da prova.
  const trilha = [
    ...passos.map((p) => ({ id: p.id, texto: p.titulo, estado: p.estado === "feito" ? ("feito" as const) : p.id === alvo?.id ? ("atual" as const) : ("futuro" as const) })),
    { id: "prova", texto: "Prova", estado: "prova" as const },
  ];

  const novo = !ultima;
  const meuDe = new Map(d.meus.map((m) => [m.chave, m]));
  const fraca = [...d.porMateria].sort((a, b) => a.pct - b.pct)[0];
  const usaPontos = !!(ultima?.max && minMax && ultima.max === minMax && ultima.pontos != null);
  const difMin = usaPontos && minPts != null ? ultima!.pontos! - minPts : null;
  const variacao = ultima && anterior ? (usaPontos && anterior.pontos != null ? ultima.pontos! - anterior.pontos : ultima.nota - anterior.nota) : null;
  const sobe = (d: number) => ({ animationDelay: `${d}ms` });
  const quadro = "flex min-w-0 flex-col gap-0 rounded-2xl border-line p-[18px] shadow-none";
  const vazio = `${quadro} border-dashed bg-transparent`;

  return (
    <>
      <div className="painel-sobe" style={sobe(0)}>
        <p className="text-sm text-muted">Olá, {primeiroNome}</p>
        <h1 className="mt-1.5 text-[clamp(28px,4vw,40px)] leading-[1.08] font-bold tracking-[-0.04em]">{titulo}</h1>
        <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted tabular-nums">
          {prazo ? (
            <>
              <span>Prova <b className="font-semibold text-fg">{prazo.longa}</b></span>
              <span>{prazo.dias === 0 ? <b className="font-semibold text-fg">A prova é hoje</b> : <><b className="font-semibold text-fg">{prazo.dias}</b> {prazo.dias === 1 ? "dia" : "dias"}</>}</span>
            </>
          ) : (
            <span>Prova sem data marcada</span>
          )}
          {minimo && <span>Mínimo <b className="font-semibold text-fg">{minimo}</b></span>}
        </p>
      </div>

      <Card className="painel-sobe mt-5 gap-0 rounded-[20px] border-line p-5 shadow-none min-[960px]:grid min-[960px]:grid-cols-[1fr_auto] min-[960px]:items-center min-[960px]:gap-6 min-[960px]:p-7" style={sobe(60)}>
        <div className="min-w-0">
          {etiqueta && <Badge className="rounded-md border-0 bg-tag-soft px-2 py-1 text-[11px] font-semibold tracking-[.06em] text-tag-text">{etiqueta}</Badge>}
          {subtitulo && <p className="mt-3 text-[22px] font-bold tracking-[-0.025em]">{subtitulo}</p>}
          {frase && <p className="mt-1.5 text-[15px] leading-normal text-muted">{frase}</p>}
          {trilha.length > 1 && (
            <ol className="mt-5 grid gap-x-1" style={{ gridTemplateColumns: `repeat(${trilha.length}, minmax(0, 1fr))` }} aria-label="Trilha até a prova">
              {trilha.map((t, i) => (
                <li key={t.id} className={`relative min-w-0 text-[11px] leading-[1.35] break-words sm:text-xs ${t.estado === "atual" ? "text-fg" : "text-muted"}`}>
                  {i < trilha.length - 1 && <span aria-hidden="true" className={`absolute top-[11px] left-[11px] h-px w-[calc(100%+4px)] ${t.estado === "feito" && trilha[i + 1].estado === "feito" ? "bg-grafico" : "bg-line"}`} />}
                  <span
                    className={`relative mb-2 grid size-[23px] place-items-center rounded-full border text-[11px] ${
                      t.estado === "feito" ? "border-grafico bg-grafico text-white" : t.estado === "atual" ? "border-fg bg-fg text-bg" : "border-line bg-surface text-muted"
                    }`}
                  >
                    {t.estado === "feito" ? "✓" : t.estado === "prova" ? "⚑" : i + 1}
                  </span>
                  {t.texto}
                  {t.estado === "prova" && prazo && <><br />{prazo.curta}</>}
                </li>
              ))}
            </ol>
          )}
        </div>
        <Link href={principal.href} className={`${PRINCIPAL} mt-[18px] h-[52px] w-full rounded-xl min-[960px]:mt-0 min-[960px]:w-auto`}>
          {principal.texto}
        </Link>
      </Card>
      {novo && gratis && (
        <p className="painel-sobe mt-3 text-[13px] text-muted" style={sobe(100)}>Se a página recarregar no meio, você volta de onde parou.</p>
      )}

      <h2 className="painel-sobe mt-8 text-[17px] font-semibold tracking-[-0.015em]" style={sobe(120)}>Seu desempenho</h2>
      <div className="painel-sobe mt-3 grid gap-3 min-[760px]:grid-cols-3" style={sobe(140)}>
        {novo ? (
          <>
            <Card className={vazio}><p className="text-[13px] text-muted">Nota</p><p className="mt-2 text-sm leading-[1.45] text-muted">Aparece aqui quando você entregar o {gratis?.titulo ?? "primeiro simulado"}.</p></Card>
            <Card className={vazio}><p className="text-[13px] text-muted">Caderno de erros</p><p className="mt-2 text-sm leading-[1.45] text-muted">Cada erro vira revisão em 1, 7 e 30 dias.</p></Card>
            <Card className={vazio}><p className="text-[13px] text-muted">Tempo por matéria</p><p className="mt-2 text-sm leading-[1.45] text-muted">Mostra qual matéria está te atrasando.</p></Card>
          </>
        ) : (
          <>
            <Card className={quadro}>
              <p className="flex justify-between text-[13px] text-muted">
                <span>Última nota</span>
                {variacao != null && variacao !== 0 && (
                  <span className={`font-semibold tabular-nums ${variacao > 0 ? "text-ok" : "text-warn"}`}>{variacao > 0 ? "+" : ""}{variacao.toLocaleString("pt-BR")}</span>
                )}
              </p>
              <p className="mt-2 text-[34px] leading-none font-bold tracking-[-0.04em] tabular-nums">
                {usaPontos ? <>{ultima!.pontos!.toLocaleString("pt-BR")}<span className="text-[.5em] tracking-[-0.01em] text-faint"> /{ultima!.max}</span></> : `${ultima!.nota}%`}
              </p>
              <div className="relative mt-3.5 h-1.5 rounded-[3px] bg-line">
                <span className={`absolute inset-y-0 left-0 rounded-[3px] ${difMin != null && difMin < 0 ? "bg-warn-fill" : "bg-ok-fill"}`} style={{ width: `${Math.max(0, Math.min(100, ultima!.nota))}%` }} />
                {minPts != null && minMax && <span className="absolute -top-1 h-3.5 w-0.5 bg-fg" style={{ left: `${(minPts / minMax) * 100}%` }} />}
              </div>
              <p className={`mt-2 text-sm leading-[1.45] tabular-nums ${difMin != null && difMin < 0 ? "text-warn" : "text-muted"}`}>
                {difMin == null
                  ? minimo ? `Mínimo do edital: ${minimo}` : "Sem mínimo do edital cadastrado"
                  : difMin >= 0
                    ? `${difMin.toLocaleString("pt-BR")} acima do mínimo do edital`
                    : `Faltam ${(-difMin).toLocaleString("pt-BR")} para o mínimo do edital`}
              </p>
            </Card>
            <Card className={quadro}>
              <p className="text-[13px] text-muted">Caderno de erros</p>
              <p className="mt-2 text-[34px] leading-none font-bold tracking-[-0.04em] tabular-nums">{pendentes}</p>
              <p className="mt-2 text-sm text-muted">para revisar hoje</p>
              <BotaoLink href="/caderno" variante="secundario" tamanho="md" className="mt-3.5 self-start">Revisar</BotaoLink>
            </Card>
            <Card className={quadro}>
              <p className="text-[13px] text-muted">Mais fraca</p>
              {fraca ? (
                <>
                  <p className="mt-2 text-[22px] leading-tight font-bold tracking-[-0.02em]">{fraca.nome}</p>
                  <p className="mt-2 text-sm text-muted tabular-nums">
                    {fraca.pct}% de acertos{fraca.tempoMedioSeg != null && ` · ${tempoCurto(fraca.tempoMedioSeg)} por questão`}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted">Aparece depois do primeiro simulado entregue.</p>
              )}
            </Card>
          </>
        )}
      </div>

      <h2 className="painel-sobe mt-8 text-[17px] font-semibold tracking-[-0.015em]" style={sobe(160)}>Simulados da {edital.orgaoCurto} · {edital.cargo}</h2>
      <Card className="painel-sobe mt-3 gap-0 overflow-hidden rounded-2xl border-line py-0 shadow-none tabular-nums" style={sobe(180)}>
        {passos.length === 0 && <p className="px-4 py-3.5 text-sm text-muted">Simulados em desenvolvimento para este concurso.</p>}
        {passos.map((p, i) => {
          const e = [...d.entregas].reverse().find((x) => x.simuladoId === p.id);
          return (
            <div key={p.id}>
              {i > 0 && <Separator />}
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 text-[15px]">
                <span className="min-w-0 truncate">{p.titulo}</span>
                <span className="flex flex-none items-center gap-3 text-sm text-muted">
                  {e ? (
                    <>
                      <span className="font-semibold text-fg">{e.pontos != null && e.max ? `${e.pontos.toLocaleString("pt-BR")}/${e.max}` : `${e.nota}%`}</span>
                      <BotaoLink href={`/simulados/${p.id}/resultado`} tamanho="sm" variante="secundario" icone={<IconeResultado />} title="Resultado">Resultado</BotaoLink>
                      <BotaoLink href={`/simulados/${p.id}`} tamanho="sm" variante="secundario" icone={<IconeRefazer />} title="Refazer">Refazer</BotaoLink>
                    </>
                  ) : p.id === gratis?.id ? (
                    <Badge className="rounded-md border-0 bg-tag-soft text-xs font-semibold text-tag-text">grátis</Badge>
                  ) : p.estado === "pronto" ? (
                    <Badge variant="outline" className="rounded-md border-line text-xs font-normal text-muted">{meuDe.get(p.id) ? "Não iniciado" : "Liberado"}</Badge>
                  ) : (
                    <>
                      {p.preco != null && formatarPreco(p.preco)}
                      <BotaoLink href={`/comprar?simulado=${p.id}`} tamanho="sm" variante="secundario">Ver</BotaoLink>
                    </>
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </Card>
      {passos.some((p) => p.estado === "venda") && (
        <div className="painel-sobe mt-6 empty:hidden" style={sobe(200)}>
          <Suspense fallback={null}>
            <OfertaPacote cargoId={edital.id} semAvulso />
          </Suspense>
        </div>
      )}
    </>
  );
}

/** Revisões do caderno de erros para hoje, no certame escolhido. */
async function revisoesHoje(cargo: string) {
  const db = await criarClienteServidor();
  const { data } = await db.rpc("caderno_pendentes", { p_cargo: cargo }).maybeSingle();
  return (data as { hoje: number } | null)?.hoje ?? 0;
}

export default function PainelPage() {
  return (
    <>
      <main>
        <div className="mx-auto w-full max-w-[1040px] px-4 pt-5 pb-10 min-[960px]:px-12 min-[960px]:pt-10 min-[960px]:pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </div>
      </main>
    </>
  );
}
