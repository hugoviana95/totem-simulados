import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { catalogo } from "./catalogo";
import type { Edital, Simulado } from "./dados";
import { criarClienteAdmin } from "./supabase/admin";

/** Bancas que não ganham página: sem banca definida e o simulado de exemplo. */
const SEM_PAGINA = new Set(["nao-informada", "totem"]);

export type ConcursoDaBanca = {
  edital: Edital;
  simulados: Simulado[];
  /** Itens de cada simulado (o do Simulado 1). */
  itens: number;
  certoErrado: boolean;
};

export type Banca = { id: string; nome: string; concursos: ConcursoDaBanca[] };

/**
 * Simulados de Certo ou Errado: a questão 1 tem formato certo_errado. As questões não saem pela API pública
 * (RLS), então a consulta usa a chave do servidor e devolve só os ids dos simulados.
 */
export async function simuladosCertoErrado(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  const db = criarClienteAdmin();
  if (!db) return [];
  const { data } = await db
    .from("simulado_questoes")
    .select("simulado_id, questoes!inner ( formato )")
    .eq("numero", 1)
    .eq("questoes.formato", "certo_errado");
  return ((data ?? []) as { simulado_id: string }[]).map((l) => l.simulado_id);
}

/** Bancas com 2 ou mais concursos com simulado no ar, cada uma com os concursos dela. Sai tudo do banco. */
export async function bancasComSimulado(): Promise<Banca[]> {
  const [{ editais, simulados }, ce] = await Promise.all([catalogo(), simuladosCertoErrado()]);
  const certoErrado = new Set(ce);
  const porBanca = new Map<string, Banca>();
  for (const e of editais) {
    if (!e.bancaId || !e.banca || SEM_PAGINA.has(e.bancaId)) continue;
    const lista = e.simulados.map((id) => simulados.find((s) => s.id === id)).filter((s): s is Simulado => !!s);
    if (!lista.length) continue;
    const b = porBanca.get(e.bancaId) ?? { id: e.bancaId, nome: e.banca, concursos: [] };
    b.concursos.push({
      edital: e,
      simulados: lista,
      itens: lista[0].materias.reduce((t, m) => t + m.questoes, 0),
      certoErrado: lista.some((s) => certoErrado.has(s.id)),
    });
    porBanca.set(e.bancaId, b);
  }
  // Marketing (29/12): página só para banca com 2 ou mais concursos no site.
  return [...porBanca.values()].filter((b) => b.concursos.length >= 2).sort((a, b) => b.concursos.length - a.concursos.length || a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function bancaComSimulado(id: string) {
  return (await bancasComSimulado()).find((b) => b.id === id) ?? null;
}

/** "120 itens de Certo ou Errado, erro desconta 1 ponto" ou "60 questões de múltipla escolha". */
export function comoEhAProva(c: Pick<ConcursoDaBanca, "itens" | "certoErrado">) {
  if (c.certoErrado) return `${c.itens} itens de Certo ou Errado, cada erro desconta 1 ponto`;
  return `${c.itens} questões de múltipla escolha`;
}
