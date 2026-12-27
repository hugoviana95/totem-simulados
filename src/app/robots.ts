import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Só as páginas públicas entram no Google; área do aluno, admin e APIs ficam de fora. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/painel", "/conta", "/comprar", "/simulados", "/api", "/auth", "/redefinir-senha", "/caderno"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
