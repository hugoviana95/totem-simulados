import type { MetadataRoute } from "next";
import { catalogo } from "@/lib/catalogo";
import { bancasComSimulado } from "@/lib/bancas";
import { concursosComCronograma } from "@/lib/cronograma";
import { noticiasPublicadas } from "@/lib/noticias";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ editais }, noticias, cronogramas, bancas] = await Promise.all([
    catalogo(),
    noticiasPublicadas(),
    concursosComCronograma(),
    bancasComSimulado(),
  ]);
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/concursos`, changeFrequency: "daily", priority: 0.9 },
    ...editais.map((e) => ({
      url: `${SITE_URL}/concursos/${e.id}`,
      changeFrequency: "weekly" as const,
      priority: e.simulados.length ? 0.8 : 0.5,
    })),
    ...bancas.map((b) => ({ url: `${SITE_URL}/bancas/${b.id}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/noticias`, changeFrequency: "daily", priority: 0.8 },
    ...cronogramas.map((id) => ({
      url: `${SITE_URL}/noticias/cronograma/${id}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...noticias.map((n) => ({
      url: `${SITE_URL}/noticias/${n.slug}`,
      lastModified: n.atualizadaEm,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/termos`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacidade`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
