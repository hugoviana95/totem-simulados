import type { Metadata } from "next";
import { SITE_DESCRICAO, SITE_NOME, SITE_URL } from "@/lib/site";
import { InicioConcursos } from "@/components/inicio-concursos";
import { InicioHeroi } from "@/components/inicio-heroi";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";
import { catalogo } from "@/lib/catalogo";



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
      logo: `${SITE_URL}/logo-512.png`,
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
  const { editais, carreiras } = await catalogo();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <SiteHeader />
      <main>
        {/* Topo + escolha do concurso: cada um leva à página dele (/prova/<cargo>). */}
        <Container>
          <InicioHeroi />
          <InicioConcursos editais={editais} carreiras={carreiras} />
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
