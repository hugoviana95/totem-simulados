import { EscolhaEdital } from "@/components/escolha-edital";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { BotaoLink, Container, Etiqueta } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { PACOTES, PRECO_AVULSO, formatarPreco, type Simulado } from "@/lib/dados";

const PASSOS = [
  { n: "01", cor: "text-accent-text", titulo: "Crie sua conta", texto: "Cadastro rápido e o primeiro simulado sai de graça." },
  { n: "02", cor: "text-ok", titulo: "Faça no tempo da prova", texto: "Mesmo número de questões, mesmas matérias e cronômetro." },
  { n: "03", cor: "text-warn", titulo: "Veja onde você está", texto: "Gabarito comentado, desempenho por matéria e sua nota contra o corte das últimas provas." },
];

export default async function Home() {
  const { editais, simulados, exemplo } = await catalogo();
  // Lista de simulados: os publicados e, no fim, os concursos anunciados que ainda não têm simulado.
  const lista: Simulado[] = exemplo
    ? simulados
    : [
        ...simulados,
        ...editais
          .filter((e) => e.simulados.length === 0)
          .map(
            (e): Simulado => ({
              id: e.id,
              concurso: `${e.orgao} · ${e.cargo}`,
              concursoCurto: e.orgaoCurto,
              banca: e.banca,
              titulo: "",
              dataProva: e.dataProva,
              duracaoMin: 0,
              materias: [],
              status: "em-breve",
              participantes: 0,
            }),
          ),
      ];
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
            <p className="font-mono text-[13px] text-muted">
              Sem assinatura · {formatarPreco(PRECO_AVULSO)} por simulado · Pix
            </p>
          </div>
          <EscolhaEdital editais={editais} simulados={simulados} />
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
              {lista.map((s, i) => (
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
                      <BotaoLink href={`/entrar?cadastro=1&proximo=/simulados/${s.id}`}>Começar</BotaoLink>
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
