import { Suspense } from "react";
import { MetaPixel } from "@/components/meta-pixel";
import { ContagemVisitas } from "@/components/contagem-visitas";
import Script from "next/script";
import { PIXEL_ID, PIXEL_LIB, PIXEL_SCRIPT } from "@/lib/pixel";
import { GTAG_LIB, GTAG_SCRIPT } from "@/lib/google-ads";
import { GuardarOrigem } from "@/components/guardar-origem";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SincronizarSessao } from "@/components/sincronizar-sessao";
import "./globals.css";
import { SITE_DESCRICAO, SITE_NOME, SITE_URL } from "@/lib/site";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

/** Na aba do site de testes, o título começa com "[Testes]" (a produção da Vercel fica sem). */
const PREFIXO_TESTES = process.env.VERCEL_ENV === "production" ? "" : "[Testes] ";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${PREFIXO_TESTES}Totem Simulados · Simulados para concursos públicos`, template: `${PREFIXO_TESTES}%s · Totem Simulados` },
  description: SITE_DESCRICAO,
  applicationName: SITE_NOME,
  keywords: [
    "simulados para concursos",
    "simulado online",
    "simulado concurso público",
    "questões de concurso",
    "gabarito comentado",
    "simulado polícia civil",
    "simulado polícia militar",
    "simulado Cebraspe",
    "simulado Vunesp",
    "simulado FGV",
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: SITE_URL,
    siteName: SITE_NOME,
    title: "Totem Simulados · Simulados para concursos públicos",
    description: SITE_DESCRICAO,
  },
  twitter: { card: "summary_large_image", title: SITE_NOME, description: SITE_DESCRICAO },
  robots: { index: true, follow: true },
  // Verificação do domínio na Meta (Business Manager); a Meta lê esta tag no <head> da página inicial.
  verification: { other: { "facebook-domain-verification": "la83ty1cdmc5tr3xcl3e44r38ftava" } },
};

// Lê o tema salvo antes da primeira pintura (padrão: escuro).
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      data-theme="dark"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Pixel da Meta: código padrão no HTML, para o Pixel Helper e o Testar eventos acharem. */}
        <script dangerouslySetInnerHTML={{ __html: PIXEL_SCRIPT }} />
        {/* Tag do Google Ads (só com o ID preenchido em lib/google-ads.ts). */}
        {GTAG_SCRIPT && <script dangerouslySetInnerHTML={{ __html: GTAG_SCRIPT }} />}
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`} />
        </noscript>
      </head>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <SincronizarSessao />
        <GuardarOrigem />
        <ContagemVisitas />
        <Script src={PIXEL_LIB} strategy="afterInteractive" />
        {GTAG_LIB && <Script src={GTAG_LIB} strategy="afterInteractive" />}
        <Suspense fallback={null}>
          <MetaPixel />
        </Suspense>
      </body>
    </html>
  );
}
