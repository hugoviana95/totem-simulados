import { diasAte } from "@/lib/datas";
import { EtiquetaStatus } from "@/components/etiqueta-status";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Suspense } from "react";
import { LinkMarcandoConcurso } from "@/components/marcar-concurso";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { botaoClasses, Cartao, Container, Etiqueta } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { formatarPreco, rotuloStatus, type Edital, type Simulado } from "@/lib/dados";
import { SITE_URL } from "@/lib/site";
import { guiaDoCargo } from "@/lib/guias";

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

const nome = (e: Edital) => `${e.orgaoCurto} · ${e.cargo}`;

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

/** "Faltam N dias" depende do relógio: fica num pedaço calculado por requisição. */
async function Faltam({ data }: { data: string }) {
  await io();
  const dias = diasAte(data, agora());
  if (dias == null || dias < 0) return <>Prepare-se para a prova</>;
  return <>{dias === 0 ? "A prova é hoje" : `Faltam ${dias} ${dias === 1 ? "dia" : "dias"}`}</>;
}

export default async function ProvaPage({ params }: PageProps<"/prova/[id]">) {
  const { id } = await params;
  const d = await dados(id);
  if (!d) notFound();
  const { edital: e, lista } = d;
  // O grátis da conta é o 1º simulado deste concurso (o teste genérico saiu).
  const exemplo = lista[0] ?? null;
  const g = await guiaDoCargo(e.id);
  const CADASTRO = `/entrar?cadastro=1&proximo=${encodeURIComponent(`/comecar/${e.id}`)}`;
  const base = lista[0];
  const questoes = base ? base.materias.reduce((t, m) => t + m.questoes, 0) : null;
  const maxMat = base ? Math.max(...base.materias.map((m) => m.questoes)) : 1;
  const qExemplo = exemplo ? exemplo.materias.reduce((t, m) => t + m.questoes, 0) : null;
  const cortes = lista.flatMap((s) => s.cortes ?? []).filter((c, i, a) => a.findIndex((x) => x.ano === c.ano && x.cargo === c.cargo) === i);
  const info = [
    e.dataProva !== "a definir" ? `Prova em ${e.dataProva}` : rotuloStatus(e),
    e.banca || null,
    g?.vagas ? `${g.vagas} vagas` : null,
    questoes ? `${questoes} questões` : null,
  ].filter(Boolean);
  const trilha = [
    ...(exemplo ? [{ t: `${exemplo.titulo} grátis`, s: `${qExemplo} questões`, f: exemplo.fase }] : []),
    ...lista.slice(1, 3).map((s) => ({ t: s.titulo, s: `${s.materias.reduce((t, m) => t + m.questoes, 0)} questões`, f: s.fase })),
    { t: "Prova", s: e.dataProva !== "a definir" ? e.dataProva.slice(0, 5) : "a definir", f: undefined },
  ];

  return (
    <>
      <SiteHeader />
      <main>
        <Container className="flex flex-col gap-6 pt-8 pb-16">
          <Link href="/" className="flex h-14 items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 text-base hover:border-muted">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate">{nome(e)}</span>
              <EtiquetaStatus cargo={e} />
            </span>
            <span className="text-sm text-muted">Trocar</span>
          </Link>

          <div className="flex items-center gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-[32px]">{nome(e)}</h1>
              <p className="text-sm text-muted tabular-nums sm:text-base">{info.join(" · ")}</p>
            </div>
          </div>

          <Cartao className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-[560px] flex-col gap-3">
              <p className="text-xs font-medium tracking-[0.08em] text-muted uppercase tabular-nums">
                <Suspense fallback="Prepare-se para a prova">
                  <Faltam data={e.dataProva} />
                </Suspense>
              </p>
              <h2 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[36px]">Descubra seu nível antes da prova.</h2>
              <p className="text-base text-muted">
                {exemplo
                  ? `Seu primeiro simulado é grátis: o ${exemplo.titulo}, com ${qExemplo} questões, nota e correção na hora. Leva 1 minuto para criar a conta.`
                  : "Crie sua conta em 1 minuto e acompanhe os simulados deste concurso."}
              </p>
              <LinkMarcandoConcurso concurso={e.id} href={CADASTRO} className="mt-2 inline-flex h-12 items-center justify-center self-start rounded-lg bg-fg px-6 font-semibold text-bg hover:opacity-90">
                {exemplo ? `Fazer o ${exemplo.titulo} grátis` : "Criar conta"}
              </LinkMarcandoConcurso>
            </div>
            <ol className="flex w-full max-w-[460px] gap-1">
              {trilha.map((p, i) => (
                <li key={i} className="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                  {i < trilha.length - 1 && <span aria-hidden="true" className="absolute top-[18px] left-1/2 h-px w-full bg-line" />}
                  <span className={`relative flex size-9 items-center justify-center rounded-full border text-sm font-semibold tabular-nums bg-surface ${i === 0 ? "border-grafico text-fg" : "border-line text-muted"} ${i === trilha.length - 1 ? "border-dashed" : ""}`}>
                    {i === trilha.length - 1 ? "⚑" : i + 1}
                  </span>
                  <span className="text-[11px] leading-tight sm:text-xs">
                    {p.t}
                    <br />
                    <span className="text-muted tabular-nums">{p.s}</span>
                    {p.f && (
                      <>
                        <br />
                        <span className="text-[10px] text-tag">{p.f === "pre-edital" ? "pré-edital" : "pós-edital"}</span>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </Cartao>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Cartao className="flex min-w-0 flex-col gap-2 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Simulados da {e.orgaoCurto}</h2>
                <Link href="/simulados" className="text-sm text-muted hover:text-fg">Ver todos</Link>
              </div>
              <ul className="flex flex-col">
                {lista.map((s, i) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 border-t border-line py-3">
                    <span className="min-w-0 truncate">{s.titulo}<span className="hidden sm:inline"> · {s.materias.reduce((t, m) => t + m.questoes, 0)} questões</span></span>
                    <span className="flex flex-none items-center gap-2">
                      {i === 0 ? <Etiqueta tom="accent">grátis</Etiqueta> : <span className="text-sm text-muted tabular-nums">{formatarPreco(s.preco ?? null)}</span>}
                      <LinkMarcandoConcurso concurso={e.id} href={i === 0 ? CADASTRO : `/comprar?simulado=${s.id}`} className={botaoClasses("secundario", "sm")}>{i === 0 ? "Fazer" : "Ver"}</LinkMarcandoConcurso>
                    </span>
                  </li>
                ))}
                {lista.length === 0 && <li className="border-t border-line py-3 text-sm text-muted">Simulados em desenvolvimento. Avisamos quando o primeiro estiver pronto.</li>}
              </ul>
            </Cartao>

            <Cartao className="flex min-w-0 flex-col gap-3 p-6">
              <h2 className="text-lg font-semibold">Como a prova é cobrada</h2>
              {base ? (
                <ul className="flex flex-col gap-3">
                  {base.materias.map((m) => (
                    <li key={m.nome} className="flex flex-col gap-1.5">
                      <span className="flex justify-between gap-3 text-sm">
                        <span>{m.nome}</span>
                        <span className="tabular-nums">{m.questoes}</span>
                      </span>
                      <span className="h-1.5 rounded-full bg-line">
                        <span className="block h-full rounded-full bg-grafico" style={{ width: `${(m.questoes / maxMat) * 100}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">As matérias aparecem quando o primeiro simulado sair.</p>
              )}
              {cortes.length > 0 && (
                <p className="text-sm text-muted tabular-nums">
                  Nota de corte: {cortes.map((c) => `${c.nota.toLocaleString("pt-BR")}/${c.maximo} em ${c.ano}`).join(" · ")}
                </p>
              )}
              <Link href={`/concursos/${e.id}`} className="text-sm text-muted underline hover:text-fg">Requisitos, etapas e edital</Link>
            </Cartao>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
