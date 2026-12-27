import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Fontes do PDF do simulado (lidas com fs na rota /simulados/[id]/pdf) e pdfkit com seus arquivos .afm.
  outputFileTracingIncludes: {
    "/simulados/[id]/pdf": ["./src/assets/fonts/**", "./node_modules/pdfkit/js/data/**"],
    "/simulados/[id]/compartilhar": ["./src/assets/fonts/**"],
  },
  serverExternalPackages: ["pdfkit"],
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
