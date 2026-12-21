import type { Metadata } from "next";
import { SITE_DESCRICAO, SITE_NOME, SITE_URL } from "@/lib/site";
import { DestaqueExemplo } from "@/components/destaque-exemplo";
import { EscolhaEdital } from "@/components/escolha-edital";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { BotaoLink, Container, Etiqueta, EtiquetaFase, NotaEstrelas } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { formatarPreco } from "@/lib/dados";

const PASSOS = [
  { n: "01", cor: "text-accent-text", titulo: "Crie sua conta", texto: "Cadastro rápido e um simulado de exemplo grátis para conhecer a plataforma." },
  { n: "02", cor: "text-ok", titulo: "Faça no tempo da prova", texto: "Mesmo número de questões, mesmas matérias e cronômetro." },
  { n: "03", cor: "text-warn", titulo: "Veja onde você está", texto: "Gabarito comentado, desempenho por matéria e sua nota contra o corte das últimas provas." },
];


export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Dados estruturados para o Google entender o site (organização + site). */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organizacao`,
      name: SITE_NOME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`,
      email: "contato@totemsimulados.com.br",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#site`,
      name: SITE_NOME,
      url: SITE_URL,
      description: SITE_DESCRICAO,
      inLanguage: "pt-BR",
      publisher: { "@id": `${SITE_URL}/#organizacao` },
    },
  ],
};

export default async function Home() {
  // Tudo o que aparece aqui vem do banco (lib/catalogo).
  const { editais, carreiras, simulados, exemplo, precoAvulso } = await catalogo();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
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
          {exemplo && <DestaqueExemplo simulado={exemplo} />}
          <EscolhaEdital editais={editais} carreiras={carreiras} simulados={simulados} precoAvulso={precoAvulso} />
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
              <ul className="overflow-hidden rounded-xl border border-line bg-surface">
                {simulados.map((s, i) => (
                  <li
                    key={s.id}
                    className={`flex flex-wrap items-center gap-4 px-6 py-5 ${i === 0 ? "bg-surface" : "border-t border-line"}`}
                  >
                    <div className="flex flex-[1_1_280px] flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <strong className="text-base">{`${s.concurso} — ${s.titulo}`}</strong>
                        <EtiquetaFase fase={s.fase} />
                        <NotaEstrelas avaliacao={s.avaliacao} />
                      </span>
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
                        {s.preco != null && (
                          <span className="text-sm font-semibold tabular-nums">{formatarPreco(s.preco)}</span>
                        )}
                        <BotaoLink href={`/comprar?simulado=${s.id}`} variante="secundario">Comprar</BotaoLink>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </Container>
          </section>
        )}

        {/* Preço */}
        {precoAvulso != null && (
          <section id="precos" className="scroll-mt-4 border-t border-line">
            <Container className="flex flex-col gap-8 py-18">
              <div className="flex flex-col gap-2">
                <h2 className="text-[32px] font-bold tracking-tight">Preço</h2>
                <p className="text-base text-muted">
                  Sem assinatura e sem pacote. Você compra só o simulado que quer fazer, quando ele sai.
                </p>
              </div>
              <div className="flex max-w-[360px] flex-col gap-3.5 rounded-xl border border-accent bg-surface p-7">
                <span className="text-[15px] text-muted">Por simulado</span>
                <span className="text-[40px] font-bold tracking-[-0.03em] tabular-nums">{formatarPreco(precoAvulso)}</span>
                <span className="text-sm text-muted">Fica na sua conta: refaça quantas vezes quiser.</span>
              </div>
              <p className="text-[13px] text-muted">
                Pagamento por Pix · <span className="text-ok">simulado liberado na hora</span>
              </p>
            </Container>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
