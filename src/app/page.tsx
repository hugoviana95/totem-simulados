import type { Metadata } from "next";
import { SITE_DESCRICAO, SITE_NOME, SITE_URL } from "@/lib/site";
import { BuscaConcurso } from "@/components/busca-concurso";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";
import { formatarPreco } from "@/lib/dados";

const PASSOS = [
  { n: "1", titulo: "Escolha seu concurso", texto: "A página mostra a sua prova: data, banca, simulados e as matérias cobradas." },
  { n: "2", titulo: "Faça o teste grátis", texto: "Um simulado de exemplo, com correção na hora, para conhecer a plataforma." },
  { n: "3", titulo: "Treine a prova inteira", texto: "Simulados completos no estilo da banca, com gabarito comentado, nota e tempo por matéria." },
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
  const { editais, carreiras, precoAvulso } = await catalogo();
  const orgaos = carreiras.flatMap((c) => c.orgaos);
  const concursos = editais.map((e) => ({
    id: e.id, orgaoId: e.orgaoId, orgaoCurto: e.orgaoCurto, orgao: e.orgao, cargo: e.cargo, banca: e.banca, uf: e.uf,
    dataProva: e.dataProva, situacao: e.situacao, temSimulado: e.simulados.length > 0,
  }));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <SiteHeader semCarreiras />
      <main>
        {/* Hero: o visitante escolhe o concurso; a página dele é /prova/<cargo> */}
        <Container className="flex flex-col gap-8 pt-14 pb-16 sm:pt-20">
          <div className="flex max-w-[760px] flex-col gap-5">
            <h1 className="text-4xl leading-[1.06] font-bold tracking-[-0.035em] sm:text-5xl">
              Simulados no formato da sua prova.
              <br />
              Saiba se você está pronto.
            </h1>
            <p className="text-xl leading-relaxed text-muted">
              Provas inéditas no estilo da banca do seu edital, com cronômetro, gabarito comentado e seu desempenho por
              matéria. Comece escolhendo o seu concurso.
            </p>
            <p className="text-sm text-muted tabular-nums">
              Sem assinatura{precoAvulso != null && ` · ${formatarPreco(precoAvulso)} por simulado`} · Pix
            </p>
          </div>
          <BuscaConcurso concursos={concursos} orgaos={orgaos} />
        </Container>

        {/* Como funciona */}
        <section id="como" className="scroll-mt-4 border-t border-line">
          <Container className="flex flex-col gap-8 py-18">
            <h2 className="text-[32px] font-bold tracking-tight">Como funciona</h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
              {PASSOS.map((p) => (
                <div key={p.n} className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface p-6">
                  <span className="text-sm font-semibold text-grafico-texto tabular-nums">{p.n}</span>
                  <h3 className="text-xl font-semibold">{p.titulo}</h3>
                  <p className="text-base leading-relaxed text-muted">{p.texto}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>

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
                <span className="text-base text-muted">Por simulado</span>
                <span className="text-[40px] font-bold tracking-[-0.03em] tabular-nums">{formatarPreco(precoAvulso)}</span>
                <span className="text-sm text-muted">Fica na sua conta: refaça quantas vezes quiser.</span>
              </div>
              <p className="text-sm text-muted">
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
