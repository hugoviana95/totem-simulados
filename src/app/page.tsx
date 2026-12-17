import { EscolhaEdital } from "@/components/escolha-edital";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { BotaoLink, Container, Etiqueta } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { formatarPreco } from "@/lib/dados";

const PASSOS = [
  { n: "01", cor: "text-accent-text", titulo: "Crie sua conta", texto: "Cadastro rápido e o primeiro simulado sai de graça." },
  { n: "02", cor: "text-ok", titulo: "Faça no tempo da prova", texto: "Mesmo número de questões, mesmas matérias e cronômetro." },
  { n: "03", cor: "text-warn", titulo: "Veja onde você está", texto: "Gabarito comentado, desempenho por matéria e sua nota contra o corte das últimas provas." },
];

export default async function Home() {
  // Tudo o que aparece aqui vem do banco (lib/catalogo).
  const { editais, simulados, pacotes } = await catalogo();
  const precoAvulso = pacotes.find((p) => p.creditos === 1)?.preco ?? null;
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero: o aluno escolhe o edital que está estudando */}
        <Container className="flex flex-col gap-10 pt-14 pb-16 sm:pt-20 sm:pb-18">
          <div className="flex max-w-[720px] flex-col gap-5">
            <h1 className="text-4xl leading-[1.06] font-bold tracking-[-0.035em] sm:text-5xl">
              Treine no formato da sua prova.
              <br />
              Saiba onde você está.
            </h1>
            <p className="text-lg leading-relaxed text-muted">
              Simulados no estilo da banca do seu edital, com correção na hora, comparação com a nota de corte das
              últimas provas e a evolução da sua nota a cada simulado.
            </p>
            <p className="text-[13px] text-muted tabular-nums">
              Sem assinatura{precoAvulso != null && ` · ${formatarPreco(precoAvulso)} por simulado`} · Pix
            </p>
          </div>
          <EscolhaEdital editais={editais} simulados={simulados} precoAvulso={precoAvulso} />
        </Container>

        {/* Como funciona */}
        <section id="como" className="scroll-mt-4 border-t border-line">
          <Container className="flex flex-col gap-8 py-18">
            <h2 className="text-[32px] font-bold tracking-tight">Como funciona</h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
              {PASSOS.map((p) => (
                <div key={p.n} className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface p-6">
                  <span className={`font-mono text-[13px] ${p.cor}`}>{p.n}</span>
                  <h3 className="text-lg font-semibold">{p.titulo}</h3>
                  <p className="text-[15px] leading-relaxed text-muted">{p.texto}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* Simulados publicados */}
        {simulados.length > 0 && (
          <section id="simulados" className="scroll-mt-4 border-t border-line">
            <Container className="flex flex-col gap-6 py-18">
              <h2 className="text-[32px] font-bold tracking-tight">Simulados</h2>
              <ul className="overflow-hidden rounded-xl border border-line">
                {simulados.map((s, i) => (
                  <li
                    key={s.id}
                    className={`flex flex-wrap items-center gap-4 px-6 py-5 ${i === 0 ? "bg-surface" : "border-t border-line"}`}
                  >
                    <div className="flex flex-[1_1_280px] flex-col gap-1">
                      <strong className="text-base">{`${s.concurso} — ${s.titulo}`}</strong>
                      <span className="font-mono text-[13px] text-muted">
                        {s.banca} · {s.status === "gratis" ? `prova em ${s.dataProva}` : `lançamento ${s.lancamento ?? "a definir"}`}
                      </span>
                    </div>
                    {s.status === "gratis" ? (
                      <>
                        <Etiqueta tom="ok">GRÁTIS</Etiqueta>
                        <BotaoLink href={`/entrar?cadastro=1&proximo=/simulados/${s.id}`}>Começar</BotaoLink>
                      </>
                    ) : (
                      <>
                        {precoAvulso != null && (
                          <span className="font-mono text-sm font-semibold">{formatarPreco(precoAvulso)}</span>
                        )}
                        <BotaoLink href="/comprar" variante="secundario">Comprar</BotaoLink>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </Container>
          </section>
        )}

        {/* Preços */}
        {pacotes.length > 0 && (
          <section id="precos" className="scroll-mt-4 border-t border-line">
            <Container className="flex flex-col gap-8 py-18">
              <div className="flex flex-col gap-2">
                <h2 className="text-[32px] font-bold tracking-tight">Preços</h2>
                <p className="text-base text-muted">
                  Sem assinatura. Você compra cada simulado quando ele sai, ou leva créditos com desconto.
                </p>
              </div>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
                {pacotes.map((p) => (
                  <div
                    key={p.id}
                    className={`flex flex-col gap-3.5 rounded-xl border p-7 ${p.destaque ? "border-accent bg-surface" : "border-line"}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15px] text-muted">{p.nome}</span>
                      {p.destaque && <Etiqueta tom="accent">MAIS ESCOLHIDO</Etiqueta>}
                    </div>
                    <span className="text-[40px] font-bold tracking-[-0.03em]">
                      {p.preco != null ? formatarPreco(p.preco) : <span className="text-2xl text-muted">Preço em breve</span>}
                    </span>
                    <span className="text-sm text-muted">{p.creditos === 1 ? "1 simulado" : `${p.creditos} simulados`}</span>
                    {p.preco != null && (
                      <BotaoLink
                        href={`/comprar?pacote=${p.id}`}
                        variante={p.destaque ? "primario" : "secundario"}
                        className="mt-2 py-[13px]"
                      >
                        {p.creditos === 1 ? "Comprar" : "Comprar créditos"}
                      </BotaoLink>
                    )}
                  </div>
                ))}
              </div>
              <p className="font-mono text-[13px] text-muted">
                Pagamento por Pix · <span className="text-ok">créditos liberados na hora</span>
              </p>
            </Container>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
