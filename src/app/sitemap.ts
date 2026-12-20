import type { MetadataRoute } from "next";
import { catalogo } from "@/lib/catalogo";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { editais } = await catalogo();
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/concursos`, changeFrequency: "daily", priority: 0.9 },
    ...editais.map((e) => ({
      url: `${SITE_URL}/concursos/${e.id}`,
      changeFrequency: "weekly" as const,
      priority: e.simulados.length ? 0.8 : 0.5,
    })),
    { url: `${SITE_URL}/entrar`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/termos`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacidade`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
