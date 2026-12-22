import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { SiteFooter } from "@/components/site-header";
import { BotaoLink, Cartao, Container } from "@/components/ui";
import { formatarPreco, type Edital } from "@/lib/dados";
import { AproveitarEscolha, SeletorConcurso } from "./concurso";
import { dadosDeExemplo, dadosDoBanco, tempoCurto } from "./dados";

export const metadata: Metadata = { title: "Área do aluno" };

/** "Prova em 28/02 · faltam 68 dias" a partir de dd/mm/aaaa (calculado no servidor). */
function prazoProva(e: Edital | undefined) {
  const m = e?.dataProva.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const dias = Math.ceil((Date.UTC(+m[3], +m[2] - 1, +m[1]) - Date.now()) / 86_400_000);
  if (dias < 0) return null;
  return `Prova em ${m[1]}/${m[2]} · ${dias === 0 ? "é hoje" : dias === 1 ? "falta 1 dia" : `faltam ${dias} dias`}`;
}

/** Quadro de resumo: o cartão inteiro é um link. */
function Quadro({ href, titulo, numero, linha }: { href: string; titulo: string; numero?: string; linha: string }) {
  return (
    <Link href={href} className="group flex flex-col gap-1.5 rounded-xl border border-line bg-surface p-5 transition-colors hover:bg-line">
      <span className="flex items-center justify-between text-sm font-medium text-muted">
        {titulo}
        <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
      </span>
      {numero && <span className="text-3xl font-bold tracking-[-0.03em] tabular-nums">{numero}</span>}
      <span className="text-sm text-muted">{linha}</span>
    </Link>
  );
}

async function Conteudo() {
  const d = (await dadosDoBanco()) ?? dadosDeExemplo();
  const edital = d.editais.find((e) => e.id === d.cargoAlvo);
  const doConcurso = new Set(edital?.simulados ?? []);
  const opcoes = d.editais.map((e) => ({ id: e.id, rotulo: `${e.orgaoCurto} · ${e.cargo}` }));

  // Meus simulados (sem o de exemplo) e os disponíveis, sempre do concurso do aluno.
  const meus = d.meus.filter((m) => doConcurso.has(m.chave));
  const naoIniciado = meus.find((m) => m.acao === "Começar");
  const disponiveis = d.disponiveis.filter((s) => doConcurso.has(s.id));
  const fezExemplo = d.simuladoExemplo == null;

  // Ação principal: uma frase e um botão, conforme o estado.
  let acao: { frase: string; botao: string; href: string; extra?: { texto: string; href: string } };
  if (!edital) acao = { frase: "Escolha seu concurso para ver os simulados dele.", botao: "Escolher concurso", href: "#meu-concurso" };
  else if (naoIniciado) acao = { frase: `${naoIniciado.nome.split(" · ")[0]} está pronto.`, botao: "Começar", href: naoIniciado.href };
  else if (meus.length === 0 && !fezExemplo && d.simuladoExemplo)
    acao = {
      frase: "Comece pelo simulado grátis.",
      botao: "Fazer simulado grátis",
      href: `/simulados/${d.simuladoExemplo.id}`,
      extra: { texto: `ou ver os simulados de ${edital.cargo}`, href: `/simulados?cargo=${edital.id}` },
    };
  else if (disponiveis[0])
    acao = {
      frase: `Próximo: ${disponiveis[0].titulo}${disponiveis[0].preco != null ? ` · ${formatarPreco(disponiveis[0].preco)}` : ""}`,
      botao: "Comprar",
      href: `/comprar?simulado=${disponiveis[0].id}`,
    };
  else if (meus.length > 0) acao = { frase: "Você já tem todos os simulados deste concurso. Refaça para treinar.", botao: "Ver meus simulados", href: "/painel/simulados" };
  else acao = { frase: `Ainda não temos simulado para ${edital.orgaoCurto} · ${edital.cargo}.`, botao: "Ver outros concursos", href: "/simulados" };

  const prazo = prazoProva(edital);
  const ultima = meus.map((m) => m.meta).find((t) => t.endsWith("de acertos"));
  const fraca = [...d.porMateria].sort((a, b) => a.pct - b.pct)[0];
  const tempos = d.porMateria.filter((m) => m.tempoMedioSeg != null);
  const tempoMedio = tempos.length ? tempos.reduce((t, m) => t + m.tempoMedioSeg!, 0) / tempos.length : null;
  const precoMin = disponiveis.length ? Math.min(...disponiveis.map((s) => s.preco ?? Infinity)) : null;

  return (
    <>
      {!d.cargoAlvo && <AproveitarEscolha validos={d.editais.map((e) => e.id)} />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">Olá, {d.nome.split(" ")[0]}</h1>
        {d.exemplo && <span className="text-sm text-muted">dados de exemplo</span>}
      </div>

      <SeletorConcurso opcoes={opcoes} atual={d.cargoAlvo} />

      {/* Ação principal */}
      <Cartao className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xl font-semibold">{acao.frase}</p>
          {prazo && <p className="text-sm text-muted tabular-nums">{prazo}</p>}
          {acao.extra && (
            <Link href={acao.extra.href} className="text-sm font-medium text-accent-text hover:underline">
              {acao.extra.texto}
            </Link>
          )}
        </div>
        <BotaoLink href={acao.href} tamanho="lg" className="w-full shrink-0 sm:w-auto">
          {acao.botao}
        </BotaoLink>
      </Cartao>

      {edital && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Quadro
            href="/painel/simulados"
            titulo="Meus simulados"
            numero={meus.length ? String(meus.length) : undefined}
            linha={
              meus.length
                ? [naoIniciado && `${meus.filter((m) => m.acao === "Começar").length} não iniciado`, ultima && `última nota ${ultima.replace(" de acertos", "")}`]
                    .filter(Boolean)
                    .join(" · ") || "todos feitos"
                : "Você ainda não tem simulados deste concurso."
            }
          />
          <Quadro
            href="/painel/desempenho"
            titulo="Desempenho"
            numero={d.ultima ? `${d.ultima.nota}%` : undefined}
            linha={
              d.ultima
                ? [fraca && `mais fraca: ${fraca.nome}`, tempoMedio != null && `${tempoCurto(tempoMedio)} por questão`].filter(Boolean).join(" · ")
                : "Seus números aparecem depois do primeiro simulado."
            }
          />
          <Quadro
            href={`/simulados?cargo=${edital.id}`}
            titulo="Disponíveis para comprar"
            numero={disponiveis.length ? String(disponiveis.length) : undefined}
            linha={
              disponiveis.length
                ? `para ${edital.cargo}${precoMin != null && isFinite(precoMin) ? ` · ${formatarPreco(precoMin)} cada` : ""}`
                : edital.simulados.length
                  ? "Você já tem todos deste concurso."
                  : "Simulado em breve para este concurso."
            }
          />
        </div>
      )}

      <p className="text-sm text-muted">
        Estudando para outro concurso?{" "}
        <Link href="#meu-concurso" className="font-medium text-accent-text hover:underline">
          Trocar
        </Link>{" "}
        ·{" "}
        <Link href="/simulados" className="font-medium text-accent-text hover:underline">
          Ver todos os simulados
        </Link>
      </p>
    </>
  );
}

export default function PainelPage() {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel" }]} />
      <main>
        <Container className="flex max-w-[960px] flex-col gap-5 pt-8 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
