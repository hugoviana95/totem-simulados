import type { NextConfig } from "next";

/** Site de testes (tudo que não é a produção da Vercel): ícone antigo (pião cinza sem fundo), para não confundir as abas com o site oficial. */
const ehTestes = process.env.VERCEL_ENV !== "production";
const ICONES = ["favicon.ico", "icon.svg", "icon1.png", "icon2.png", "icon3.png", "apple-icon.png"];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Fontes do PDF do simulado (lidas com fs na rota /simulados/[id]/pdf) e pdfkit com seus arquivos .afm.
  outputFileTracingIncludes: {
    "/simulados/[id]/pdf": ["./src/assets/fonts/**", "./node_modules/pdfkit/js/data/**"],
    "/simulados/[id]/compartilhar": ["./src/assets/fonts/**"],
  },
  serverExternalPackages: ["pdfkit"],
  async rewrites() {
    return {
      beforeFiles: ehTestes ? ICONES.map((f) => ({ source: `/${f}`, destination: `/testes/${f}` })) : [],
      afterFiles: [],
      fallback: [],
    };
  },
  experimental: {
    // Arquivos de simulado (JSON) enviados pela página /admin/simulados.
    serverActions: { bodySizeLimit: "4mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
