import { Suspense } from "react";
import { MetaPixel } from "@/components/meta-pixel";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SincronizarSessao } from "@/components/sincronizar-sessao";
import "./globals.css";
import { SITE_DESCRICAO, SITE_NOME, SITE_URL } from "@/lib/site";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Totem Simulados · Simulados para concursos públicos", template: "%s · Totem Simulados" },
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
      </head>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <SincronizarSessao />
        <Suspense fallback={null}>
          <MetaPixel />
        </Suspense>
      </body>
    </html>
  );
}
