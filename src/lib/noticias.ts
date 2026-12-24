import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { criarClienteServidor } from "./supabase/servidor";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabaseConfigurado } from "./supabase/config";

/**
 * Notícias de concursos (/noticias), lidas da tabela `noticias`.
 * O público vê só as publicadas (cache de minutos, como o catálogo).
 * Rascunhos só aparecem para o admin logado (RLS), fora do cache, como prévia.
 */
export type Noticia = {
  slug: string;
  concursoId: string;
  cargoId: string | null;
  orgaoId: string | null;
  orgaoCurto: string;
  cargosRotulo: string | null;
  titulo: string;
  resumo: string;
  corpo: string;
  fonteUrl: string;
  fonteNome: string;
  publicada: boolean;
  publicadaEm: string | null;
  atualizadaEm: string;
};

const COLUNAS =
  "slug, concurso_id, cargo_id, cargos_rotulo, titulo, resumo, corpo_md, fonte_url, fonte_nome, publicada, publicada_em, atualizada_em, concursos ( orgao_curto, orgao_id, orgaos ( nome_curto ) )";

type Linha = {
  slug: string;
  concurso_id: string;
  cargo_id: string | null;
  cargos_rotulo: string | null;
  titulo: string;
  resumo: string;
  corpo_md: string;
  fonte_url: string;
  fonte_nome: string;
  publicada: boolean;
  publicada_em: string | null;
  atualizada_em: string;
  concursos: { orgao_curto: string | null; orgao_id: string | null; orgaos: { nome_curto: string | null } | null } | null;
};

function converter(l: Linha): Noticia {
  return {
    slug: l.slug,
    concursoId: l.concurso_id,
    cargoId: l.cargo_id,
    orgaoId: l.concursos?.orgao_id ?? null,
    orgaoCurto: l.concursos?.orgaos?.nome_curto || l.concursos?.orgao_curto || "",
    cargosRotulo: l.cargos_rotulo,
    titulo: l.titulo,
    resumo: l.resumo,
    corpo: l.corpo_md,
    fonteUrl: l.fonte_url,
    fonteNome: l.fonte_nome,
    publicada: l.publicada,
    publicadaEm: l.publicada_em,
    atualizadaEm: l.atualizada_em,
  };
}

const clientePublico = () =>
  createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false, autoRefreshToken: false } });

/** Todas as notícias publicadas, da mais nova para a mais antiga. */
export async function noticiasPublicadas(): Promise<Noticia[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("noticias");
  if (!supabaseConfigurado) return [];
  const { data } = await clientePublico()
    .from("noticias")
    .select(COLUNAS)
    .eq("publicada", true)
    .order("publicada_em", { ascending: false });
  return ((data ?? []) as unknown as Linha[]).map(converter);
}

/** Rascunhos: só voltam linhas para o admin logado (a RLS esconde dos outros). */
export async function rascunhosDoAdmin(): Promise<Noticia[]> {
  if (!supabaseConfigurado) return [];
  const db = await criarClienteServidor();
  const { data } = await db.from("noticias").select(COLUNAS).eq("publicada", false).order("criada_em", { ascending: false });
  return ((data ?? []) as unknown as Linha[]).map(converter);
}

/** Notícia não publicada pelo endereço (prévia do admin). */
export async function rascunhoPorSlug(slug: string): Promise<Noticia | null> {
  if (!supabaseConfigurado) return null;
  const db = await criarClienteServidor();
  const { data } = await db.from("noticias").select(COLUNAS).eq("slug", slug).eq("publicada", false).maybeSingle();
  return data ? converter(data as unknown as Linha) : null;
}

const FUSO = "America/Sao_Paulo";

/** "24/12/2026" no fuso de São Paulo. */
export function dataNoticia(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: FUSO });
}

/** "24/12/2026 às 10:45" no fuso de São Paulo. */
export function dataHoraNoticia(iso: string) {
  const d = new Date(iso);
  const hora = d.toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
  return `${dataNoticia(iso)} às ${hora}`;
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** { dia: "24 dez", ano: "2026" } no fuso de São Paulo, para a linha do tempo. */
export function partesDataNoticia(iso: string) {
  const [d, m, a] = dataNoticia(iso).split("/");
  return { dia: `${Number(d)} ${MESES[Number(m) - 1]}`, ano: a };
}
