import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { catalogo } from "./catalogo";
import { hojeBrasilia } from "./datas";
import type { Edital } from "./dados";
import { criarClienteServidor } from "./supabase/servidor";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabaseConfigurado } from "./supabase/config";

/**
 * Cronograma dos concursos (/noticias e /noticias/cronograma/<concurso>), lido da tabela eventos_concurso.
 * Os eventos são lidos a cada visita, com a sessão de quem abre (o admin vê também os não publicados),
 * e "hoje" é sempre o dia de São Paulo na hora da visita: nada fica congelado pelo cache.
 */

export type SituacaoEvento = "aconteceu" | "marcado" | "previsto";
export type TipoEvento = "edital" | "inscricao_inicio" | "inscricao_fim" | "prova" | "outro";

export type Evento = {
  id: string;
  concursoId: string;
  orgaoCurto: string;
  data: string; // AAAA-MM-DD
  dataFim: string | null;
  precisao: "dia" | "mes";
  situacao: "marcado" | "previsto";
  tipo: TipoEvento;
  titulo: string;
  origem: "oficial" | "imprensa";
  veiculo: string | null;
  fonteUrl: string;
  fonteNome: string | null;
  noticiaSlug: string | null;
  publicado: boolean;
};

type Linha = {
  id: string;
  concurso_id: string;
  data: string;
  data_fim: string | null;
  precisao: "dia" | "mes";
  situacao: "marcado" | "previsto";
  tipo: TipoEvento;
  titulo: string;
  origem: "oficial" | "imprensa";
  veiculo: string | null;
  fonte_url: string;
  fonte_nome: string | null;
  noticia_slug: string | null;
  publicado: boolean;
  concursos: { orgao_curto: string | null; orgaos: { nome_curto: string | null } | null } | null;
};

const COLUNAS =
  "id, concurso_id, data, data_fim, precisao, situacao, tipo, titulo, origem, veiculo, fonte_url, fonte_nome, noticia_slug, publicado, concursos ( orgao_curto, orgaos ( nome_curto ) )";

const converter = (l: Linha): Evento => ({
  id: l.id,
  concursoId: l.concurso_id,
  orgaoCurto: l.concursos?.orgaos?.nome_curto || l.concursos?.orgao_curto || "",
  data: l.data,
  dataFim: l.data_fim,
  precisao: l.precisao,
  situacao: l.situacao,
  tipo: l.tipo,
  titulo: l.titulo,
  origem: l.origem,
  veiculo: l.veiculo,
  fonteUrl: l.fonte_url,
  fonteNome: l.fonte_nome,
  noticiaSlug: l.noticia_slug,
  publicado: l.publicado,
});

/** Eventos que quem está vendo pode ler (RLS), em ordem de data. Sem concurso: todos. */
export async function eventosVisiveis(concursoId?: string): Promise<Evento[]> {
  if (!supabaseConfigurado) return [];
  const db = await criarClienteServidor();
  let q = db.from("eventos_concurso").select(COLUNAS).order("data").order("criado_em");
  if (concursoId) q = q.eq("concurso_id", concursoId);
  const { data } = await q;
  return ((data ?? []) as unknown as Linha[]).map(converter);
}

/** Concursos com pelo menos um evento publicado (sitemap e indexação). Cache de minutos. */
export async function concursosComCronograma(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  if (!supabaseConfigurado) return [];
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await db.from("eventos_concurso").select("concurso_id").eq("publicado", true);
  return [...new Set(((data ?? []) as { concurso_id: string }[]).map((l) => l.concurso_id))];
}

/** Concurso do cronograma: órgão, cargos com simulado (do catálogo) e o ano. */
export type ConcursoCronograma = {
  id: string;
  orgaoId: string | null;
  orgaoCurto: string;
  orgao: string;
  ano: string | null;
  cargos: Edital[];
};

/** Concursos que têm simulado publicado, um por concurso (os cargos ficam juntos). */
export async function concursosDoCronograma(): Promise<ConcursoCronograma[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  if (!supabaseConfigurado) return [];
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false, autoRefreshToken: false } });
  const [{ editais }, { data }] = await Promise.all([catalogo(), db.from("cargos").select("id, concurso_id")]);
  const concursoDoCargo = new Map(((data ?? []) as { id: string; concurso_id: string }[]).map((c) => [c.id, c.concurso_id]));
  const porConcurso = new Map<string, ConcursoCronograma>();
  for (const e of editais) {
    const id = concursoDoCargo.get(e.id);
    if (!id || !e.simulados.length) continue;
    const atual = porConcurso.get(id);
    if (atual) atual.cargos.push(e);
    else
      porConcurso.set(id, {
        id,
        orgaoId: e.orgaoId ?? null,
        orgaoCurto: e.orgaoCurto,
        orgao: e.orgao,
        ano: id.match(/(\d{4})$/)?.[1] ?? null,
        cargos: [e],
      });
  }
  return [...porConcurso.values()];
}

/** Hoje em São Paulo ("AAAA-MM-DD"), lido na hora da visita (connection() tira do prerender). */
export async function hojeSP() {
  await connection();
  return hojeBrasilia(Date.now());
}

/** Dias de calendário de `de` até `ate` (datas "AAAA-MM-DD"). */
export function diasEntre(de: string, ate: string) {
  const ms = (d: string) => {
    const [a, m, dia] = d.split("-").map(Number);
    return Date.UTC(a, m - 1, dia);
  };
  return Math.round((ms(ate) - ms(de)) / 86_400_000);
}

/** Como o ponto aparece hoje: previsto fica previsto; o resto vira "aconteceu" quando a data passa. */
export function situacaoHoje(e: Evento, hoje: string): SituacaoEvento {
  if (e.situacao === "previsto") return "previsto";
  return (e.dataFim ?? e.data) < hoje ? "aconteceu" : "marcado";
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Data do ponto: { dia: "05 nov" | "15–19 fev" | "fev", ano: "2026" }. */
export function rotuloData(e: Pick<Evento, "data" | "dataFim" | "precisao">) {
  const [a, m, d] = e.data.split("-");
  const mes = MESES[Number(m) - 1];
  if (e.precisao === "mes") return { dia: mes, ano: a };
  if (e.dataFim && e.dataFim !== e.data) {
    const [, m2, d2] = e.dataFim.split("-");
    const mes2 = MESES[Number(m2) - 1];
    return { dia: m2 === m ? `${d}–${d2} ${mes}` : `${d} ${mes}–${d2} ${mes2}`, ano: a };
  }
  return { dia: `${d} ${mes}`, ano: a };
}

/** "07/01/2027" */
export const dataBR = (iso: string) => iso.split("-").reverse().join("/");

/** Fase em que o concurso está hoje, pelos tipos de evento. */
export function faseAtual(eventos: Evento[], hoje: string): string {
  const oficiais = eventos.filter((e) => e.situacao === "marcado");
  const prova = oficiais.find((e) => e.tipo === "prova");
  const fimInsc = oficiais.find((e) => e.tipo === "inscricao_fim");
  const inicioInsc = oficiais.find((e) => e.tipo === "inscricao_inicio");
  const edital = oficiais.find((e) => e.tipo === "edital");
  if (prova && prova.data === hoje) return "Dia de prova";
  if (prova && prova.data < hoje) return "Provas realizadas";
  if (fimInsc && fimInsc.data >= hoje && (!inicioInsc || inicioInsc.data <= hoje)) return "Inscrições abertas";
  if (fimInsc && fimInsc.data < hoje) return "Inscrições encerradas, a caminho da prova";
  if (edital && edital.data <= hoje) return "Edital publicado";
  const ultimo = [...eventos].reverse().find((e) => situacaoHoje(e, hoje) === "aconteceu");
  return ultimo ? ultimo.titulo : "Em preparação";
}

/** Próximo evento a partir de hoje (inclusive). */
export function proximoEvento(eventos: Evento[], hoje: string) {
  return eventos.find((e) => (e.dataFim ?? e.data) >= hoje) ?? null;
}
