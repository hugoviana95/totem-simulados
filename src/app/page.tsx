import { SiteFooter, SiteHeader } from "@/components/site-header";
import { BotaoLink, Container, Etiqueta } from "@/components/ui";
import { PACOTES, PRECO_AVULSO, SIMULADOS, formatarPreco } from "@/lib/dados";

const PASSOS = [
  { n: "01", cor: "text-accent-text", titulo: "Crie sua conta", texto: "Cadastro rápido e o primeiro simulado sai de graça." },
  { n: "02", cor: "text-ok", titulo: "Faça no tempo da prova", texto: "Mesmo número de questões, mesmas matérias e cronômetro." },
  { n: "03", cor: "text-warn", titulo: "Veja onde você está", texto: "Gabarito comentado, desempenho por matéria e sua nota contra o corte das últimas provas." },
];

export default function Home() {
  const destaque = SIMULADOS[0];
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <Container className="flex flex-wrap items-center gap-14 pt-16 pb-16 sm:pt-22 sm:pb-18">
          <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-6">
            <span className="self-start rounded-full border border-line px-2.5 py-1.5 font-mono text-xs tracking-[0.08em] text-accent-text uppercase">
              {destaque.concurso} · {destaque.banca}
            </span>
            <h1 className="text-4xl leading-[1.06] font-bold tracking-[-0.035em] sm:text-5xl">
              Treine no formato da prova.
              <br />
              Saiba onde você está.
            </h1>
            <p className="max-w-[520px] text-lg leading-relaxed text-muted">
              Simulados no estilo da banca, com correção na hora, comparação com a nota de corte das últimas provas e a
              evolução da sua nota a cada simulado.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <BotaoLink href="/entrar?cadastro=1" tamanho="lg">Fazer simulado grátis</BotaoLink>
              <BotaoLink href="#precos" variante="secundario" tamanho="lg">Ver preços</BotaoLink>
            </div>
            <p className="font-mono text-[13px] text-muted">
              Sem assinatura · {formatarPreco(PRECO_AVULSO)} por simulado · Pix
            </p>
          </div>

          {/* Prévia da tela de prova */}
          <div aria-hidden="true" className="flex min-w-0 flex-[1_1_400px] flex-col gap-4 rounded-[14px] border border-line bg-surface p-6">
            <div className="flex justify-between font-mono text-xs text-muted">
              <span>Questão 07 / 60</span>
              <span className="text-warn">02:14:38</span>
            </div>
            <div className="h-1 rounded bg-line">
              <div className="h-1 w-[12%] rounded bg-accent" />
            </div>
            <p className="text-[15px] leading-relaxed">[Enunciado da questão de exemplo, no estilo da banca.]</p>
            <div className="flex flex-col gap-2 text-sm">
              {["A", "B", "C", "D", "E"].map((l) => (
                <div
                  key={l}
                  className={`flex gap-3 rounded-lg border p-3 ${l === "B" ? "border-accent bg-accent-soft" : "border-line"}`}
                >
                  <span className={`font-mono ${l === "B" ? "font-semibold text-accent-text" : "text-muted"}`}>{l}</span>
                  Alternativa {l}
                </div>
              ))}
            </div>
          </div>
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

        {/* Simulados */}
        <section id="simulados" className="scroll-mt-4 border-t border-line">
          <Container className="flex flex-col gap-6 py-18">
            <h2 className="text-[32px] font-bold tracking-tight">Simulados</h2>
            <ul className="overflow-hidden rounded-xl border border-line">
              {SIMULADOS.map((s, i) => (
                <li
                  key={s.id}
                  className={`flex flex-wrap items-center gap-4 px-6 py-5 ${i === 0 ? "bg-surface" : "border-t border-line"}`}
                >
                  <div className="flex flex-[1_1_280px] flex-col gap-1">
                    <strong className={`text-base ${s.status === "em-breve" ? "text-muted" : ""}`}>
                      {s.status === "em-breve" ? s.concurso : `${s.concurso} — ${s.titulo}`}
                    </strong>
                    <span className="font-mono text-[13px] text-muted">
                      {s.banca} ·{" "}
                      {s.status === "gratis" && `prova em ${s.dataProva}`}
                      {s.status === "pago" && <span className="text-warn">lançamento {s.lancamento}</span>}
                      {s.status === "em-breve" && <span className="text-warn">em breve</span>}
                    </span>
                  </div>
                  {s.status === "gratis" && (
                    <>
                      <Etiqueta tom="ok">GRÁTIS</Etiqueta>
                      <BotaoLink href="/entrar?cadastro=1">Começar</BotaoLink>
                    </>
                  )}
                  {s.status === "pago" && (
                    <>
                      <span className="font-mono text-sm font-semibold">{formatarPreco(PRECO_AVULSO)}</span>
                      <BotaoLink href="/comprar" variante="secundario">Comprar</BotaoLink>
                    </>
                  )}
                  {s.status === "em-breve" && (
                    <BotaoLink href="/entrar?cadastro=1" variante="secundario" className="text-muted">Avise-me</BotaoLink>
                  )}
                </li>
              ))}
            </ul>
          </Container>
        </section>

        {/* Preços */}
        <section id="precos" className="scroll-mt-4 border-t border-line">
          <Container className="flex flex-col gap-8 py-18">
            <div className="flex flex-col gap-2">
              <h2 className="text-[32px] font-bold tracking-tight">Preços</h2>
              <p className="text-base text-muted">
                Sem assinatura. Você compra cada simulado quando ele sai, ou leva créditos com desconto.
              </p>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
              {PACOTES.map((p) => (
                <div
                  key={p.id}
                  className={`flex flex-col gap-3.5 rounded-xl border p-7 ${p.destaque ? "border-accent bg-surface" : "border-line"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] text-muted">{p.nome}</span>
                    {p.destaque && <Etiqueta tom="accent">MAIS ESCOLHIDO</Etiqueta>}
                  </div>
                  <span className="text-[40px] font-bold tracking-[-0.03em]">{formatarPreco(p.preco)}</span>
                  <span className="text-sm text-muted">
                    {p.creditos === 1 ? "1 simulado" : `${p.creditos} simulados · [X]% de desconto`}
                  </span>
                  <BotaoLink
                    href={`/comprar?pacote=${p.id}`}
                    variante={p.destaque ? "primario" : "secundario"}
                    className="mt-2 py-[13px]"
                  >
                    {p.creditos === 1 ? "Comprar" : "Comprar créditos"}
                  </BotaoLink>
                </div>
              ))}
            </div>
            <p className="font-mono text-[13px] text-muted">
              Pagamento por Pix · <span className="text-ok">créditos liberados na hora</span>
            </p>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
