import { diasAte } from "@/lib/datas";
import type { Metadata } from "next";
import { CartaoPacote } from "@/components/cartao-pacote";
import { pacoteDoCargo } from "@/lib/pacotes";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Suspense } from "react";
import { LinkMarcandoConcurso } from "@/components/marcar-concurso";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { botaoClasses, Container } from "@/components/ui";
import { BarraGratis, BarrasMaterias } from "@/components/concurso-cliente";
import { Trilha, rotuloCurto } from "@/components/trilha";
import { simuladosCertoErrado } from "@/lib/bancas";
import { catalogo } from "@/lib/catalogo";
import { formatarPreco, rotuloStatus, type Simulado } from "@/lib/dados";
import { SITE_URL } from "@/lib/site";
import { guiaDoCargo, minimoDoCargo } from "@/lib/guias";
import { BotaoEstudar } from "@/components/botao-estudar";
import { getUsuario } from "@/lib/auth";
import { concursosDoAluno } from "@/lib/concurso-aluno";

/** Logado que estuda para outro concurso: botão com borda que troca o concurso da conta e abre o painel. */
async function EstudarEste({ cargoId }: { cargoId: string }) {
  const usuario = await getUsuario();
  if (!usuario) return null;
  const { atual } = await concursosDoAluno(usuario.id);
  if (atual?.id === cargoId)
    return (
      <p className="mt-3 text-center text-sm text-muted">
        Você estuda para este concurso. <Link href="/painel" className="font-medium text-fg hover:underline">Ir para o painel</Link>
      </p>
    );
  return (
    <div className="mt-3 flex flex-col items-stretch gap-1.5 text-center">
      <BotaoEstudar cargo={cargoId} className="h-11 w-full rounded-lg border-line bg-surface text-[15px] hover:bg-line" />
    </div>
  );
}

/**
 * Página do concurso escolhido na página inicial (endereço próprio para posts e anúncios).
 * O texto para o Google fica no guia /concursos/<cargo>: esta página aponta para ele como canônica.
 */


async function dados(id: string) {
  const { editais, simulados } = await catalogo();
  const edital = editais.find((e) => e.id === id);
  if (!edital) return null;
  const lista = edital.simulados.map((s) => simulados.find((x) => x.id === s)).filter((s): s is Simulado => !!s);
  return { edital, lista };
}

export async function generateStaticParams() {
  const { editais } = await catalogo();
  return editais.length ? editais.map((e) => ({ id: e.id })) : [{ id: "exemplo" }];
}


export async function generateMetadata({ params }: PageProps<"/prova/[id]">): Promise<Metadata> {
  const { id } = await params;
  const d = await dados(id);
  if (!d) return { title: "Concurso não encontrado", robots: { index: false } };
  const titulo = `Simulados ${d.edital.orgaoCurto} ${d.edital.cargo}`;
  const descricao = d.edital.simulados.length
    ? `Simulados para ${d.edital.orgao} (${d.edital.cargo}) no estilo da banca ${d.edital.banca || "do edital"}, com o primeiro simulado grátis, gabarito comentado e desempenho por matéria.`
    : `${d.edital.orgao} (${d.edital.cargo}): simulados em desenvolvimento no estilo da banca ${d.edital.banca || "do edital"}.`;
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: `/concursos/${id}` },
    openGraph: { title: titulo, description: descricao, url: `${SITE_URL}/prova/${id}` },
  };
}

const agora = () => Date.now();

/** Contagem "N dias até a prova" (fuso de São Paulo, relógio do servidor): pedaço calculado por requisição. */
async function Contagem({ data }: { data: string }) {
  await io();
  const dias = diasAte(data, agora());
  if (dias == null || dias < 0) return null;
  return (
    <div className="inicio-surge flex items-baseline gap-3.5 min-[960px]:mt-9" style={{ animationDelay: "280ms" }}>
      <span className="text-[clamp(64px,8vw,104px)] leading-[.9] font-bold tracking-[-0.055em] tabular-nums">{dias}</span>
      <span className="text-[15px] leading-[1.35] text-muted">
        {dias === 0 ? "a prova é hoje" : <>{dias === 1 ? "dia" : "dias"} até<br />a prova</>}
      </span>
    </div>
  );
}

export default async function ProvaPage({ params }: PageProps<"/prova/[id]">) {
  const { id } = await params;
  const d = await dados(id);
  if (!d) notFound();
  const { edital: e, lista } = d;
  const [pacote, g, minimo, ce] = await Promise.all([pacoteDoCargo(e.id), guiaDoCargo(e.id), minimoDoCargo(e.id), simuladosCertoErrado()]);
  // O grátis da conta é o 1º simulado deste concurso.
  const exemplo = lista[0] ?? null;
  const CADASTRO = `/entrar?cadastro=1&proximo=${encodeURIComponent(`/comecar/${e.id}`)}`;
  const base = lista[0];
  const certoErrado = !!base && ce.includes(base.id);
  const unidade = certoErrado ? "itens" : "questões";
  const qtdDe = (s: Simulado) => s.materias.reduce((t, m) => t + m.questoes, 0);
  const questoes = base ? qtdDe(base) : null;
  const estilo = e.banca ? `estilo ${e.banca}` : "estilo da banca";
  const temData = /^\d{2}\/\d{2}\/\d{4}$/.test(e.dataProva);
  const meta = [
    temData ? <>Prova <b className="font-semibold text-fg">{e.dataProva}</b></> : null,
    g?.vagas ? <><b className="font-semibold text-fg">{g.vagas.split(" (")[0]}</b> vagas</> : null,
    questoes ? <><b className="font-semibold text-fg">{questoes}</b> {certoErrado ? "itens de Certo ou Errado" : "questões"}</> : null,
    minimo ? <>Mínimo <b className="font-semibold text-fg">{minimo}</b></> : null,
  ].filter(Boolean);
  const trilha = [
    ...lista.map((s, i) => ({ t: i === 0 ? <>{rotuloCurto(s.titulo)}<br />grátis</> : rotuloCurto(s.titulo) })),
    { t: <>Prova{temData && <><br />{e.dataProva.slice(0, 5)}</>}</> },
  ];
  const secao = "border-t border-line py-[72px]";
  const h2 = "max-w-[14em] text-[clamp(28px,3.6vw,40px)] leading-[1.08] font-bold tracking-[-0.035em]";
  const lead = "mt-3.5 max-w-[36em] text-[17px] leading-[1.55] text-muted";

  return (
    <>
      <SiteHeader />
      <main className="max-[959px]:pb-20">
        <Container>
          <nav aria-label="Trilha" className="pt-5 text-[13px] text-muted sm:pt-8">
            <Link href="/" className="hover:text-fg">Início</Link> / <Link href="/concursos" className="hover:text-fg">Concursos</Link> / {e.orgaoCurto}
          </nav>

          <section className="grid gap-8 pt-5 pb-[72px] min-[960px]:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] min-[960px]:items-start min-[960px]:gap-x-16 min-[960px]:gap-y-0 min-[960px]:pt-10 min-[960px]:pb-24 min-[960px]:[grid-template-areas:'a_p'_'b_p']">
            <div className="min-[960px]:[grid-area:a]">
              <p className="inicio-surge inline-flex items-center gap-2.5 text-[13px] font-medium text-muted" style={{ animationDelay: "0ms" }}>
                <span aria-hidden="true" className="size-1.5 rounded-full bg-ok-fill" />
                {[rotuloStatus(e), e.banca].filter(Boolean).join(" · ")}
              </p>
              <h1 className="mt-4 text-[clamp(38px,6.4vw,80px)] leading-[.98] font-bold tracking-[-0.048em]">
                <span className="inicio-linha"><span style={{ animationDelay: "40ms" }}>{e.orgaoCurto}</span></span>{" "}
                <span className="inicio-linha"><span style={{ animationDelay: "110ms" }} className="text-faint">{e.cargo}</span></span>
              </h1>
              {meta.length > 0 && (
                <p className="inicio-surge mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted tabular-nums" style={{ animationDelay: "220ms" }}>
                  {meta.map((m, i) => <span key={i}>{m}</span>)}
                </p>
              )}
              {e.aviso && <p className="inicio-surge mt-3 text-sm text-muted" style={{ animationDelay: "240ms" }}>{e.aviso}</p>}
            </div>

            <div id="painel-gratis" className="inicio-surge rounded-[20px] border border-line bg-surface p-5 sm:p-7 min-[960px]:sticky min-[960px]:top-24 min-[960px]:[grid-area:p]" style={{ animationDelay: "300ms" }}>
              <h2 className="text-xl font-bold tracking-[-0.025em] sm:text-[22px]">Descubra seu nível antes da prova.</h2>
              <p className="mt-2 text-[15px] leading-normal text-muted">
                {exemplo
                  ? `${exemplo.titulo} grátis: ${qtdDe(exemplo)} ${unidade} no ${estilo}, com nota, tempo por questão e caderno de erros na hora.`
                  : "Crie sua conta em 1 minuto e acompanhe os simulados deste concurso."}
              </p>
              <LinkMarcandoConcurso concurso={e.id} gratis={!!exemplo} href={CADASTRO} className={`${botaoClasses("primario", "lg")} mt-4 h-[52px]! w-full text-base! sm:mt-5`}>
                {exemplo ? `Fazer o ${exemplo.titulo} grátis` : "Criar conta"}
              </LinkMarcandoConcurso>
              <Suspense fallback={null}>
                <EstudarEste cargoId={e.id} />
              </Suspense>
              <ul className="mt-5 border-t border-line tabular-nums">
                {lista.map((s, i) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 border-b border-line py-3.5 text-[15px] last:border-b-0">
                    <span className="min-w-0 truncate">{s.titulo}</span>
                    <span className="flex flex-none items-center gap-3 text-sm text-muted">
                      {i === 0 ? (
                        <span className="rounded-md bg-tag-soft px-2 py-[3px] text-xs font-semibold text-tag-text">grátis</span>
                      ) : (
                        <>
                          {formatarPreco(s.preco ?? null)}
                          <LinkMarcandoConcurso concurso={e.id} href={`/comprar?simulado=${s.id}`} className={`${botaoClasses("secundario", "sm")} h-8`}>Ver</LinkMarcandoConcurso>
                        </>
                      )}
                    </span>
                  </li>
                ))}
                {lista.length === 0 && <li className="py-3.5 text-sm text-muted">Simulados em desenvolvimento. Avisamos quando o primeiro estiver pronto.</li>}
              </ul>
            </div>

            <div className="min-[960px]:[grid-area:b]">
              {temData && (
                <Suspense fallback={null}>
                  <Contagem data={e.dataProva} />
                </Suspense>
              )}
              {lista.length > 0 && (
                <div className="inicio-surge mt-9" style={{ animationDelay: "340ms" }}>
                  <Trilha passos={trilha.map((p, i) => ({ id: String(i), rotulo: p.t, estado: i === 0 ? "atual" : i === trilha.length - 1 ? "prova" : "futuro" }))} />
                </div>
              )}
            </div>
          </section>

          <section className={secao}>
            <h2 className={h2}>O que você recebe ao entregar a prova.</h2>
            <p className={lead}>Não é só uma nota. Em segundos você sabe onde perdeu ponto, onde perdeu tempo e o que revisar.</p>
            <div className="mt-10 grid gap-4 min-[900px]:grid-cols-3">
              {[
                ["Nota contra o mínimo do edital", <>41<span key="m" className="text-[.55em] text-faint"> /60</span></>, "Acima ou abaixo do mínimo, na hora, com o gabarito comentado."],
                ["Tempo por questão", "2min 36s", "Em cada matéria, para saber o que está te atrasando."],
                ["Caderno de erros", "19", "Cada erro volta para revisão em 1, 7 e 30 dias."],
              ].map(([k, v, t]) => (
                <div key={k as string} className="rounded-[20px] border border-line bg-surface p-6">
                  <p className="text-[13px] text-muted">{k}</p>
                  <p aria-hidden="true" className="mt-2.5 text-[40px] font-bold tracking-[-0.04em] tabular-nums">{v}</p>
                  <p className="mt-2.5 text-[15px] leading-normal text-muted">{t}</p>
                </div>
              ))}
            </div>
          </section>

          <section className={secao}>
            <h2 className={h2}>Como a prova é cobrada.</h2>
            {base ? (
              <>
                <p className={lead}>{questoes} {certoErrado ? "itens de Certo ou Errado (cada erro anula um acerto)" : "questões"}, divididos como no edital. Os simulados seguem a mesma divisão.</p>
                <BarrasMaterias materias={base.materias.map((m) => ({ nome: m.nome, questoes: m.questoes }))} />
              </>
            ) : (
              <p className={lead}>As matérias aparecem quando o primeiro simulado sair.</p>
            )}
            <p className="mt-5 text-sm text-muted">
              {minimo && <>Mínimo para aprovação: {minimo} (edital). </>}
              <Link href={`/concursos/${e.id}`} className="text-fg underline decoration-faint underline-offset-[3px]">Requisitos, etapas e edital</Link>
            </p>
          </section>

          {pacote && (
            <section className={`${secao} pb-28`}>
              <h2 className={`${h2} mb-10`}>Escolha como continuar.</h2>
              <CartaoPacote pacote={pacote} posComPreCentavos={pacote.posComPreCentavos} avulso={pacote.simulados[0]} />
            </section>
          )}
        </Container>
        {exemplo && (
          <BarraGratis alvo="painel-gratis" concurso={e.id} href={CADASTRO} titulo={`${exemplo.titulo} grátis`} detalhe={`${qtdDe(exemplo)} ${unidade} · ${estilo}`}>
            Fazer grátis
          </BarraGratis>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
