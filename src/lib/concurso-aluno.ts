import "server-only";
import { cache } from "react";
import { catalogo } from "@/lib/catalogo";
import type { Edital } from "@/lib/dados";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type ConcursoMenu = { id: string; sigla: string; titulo: string; /** "PC PE · Agente" (sem a banca). */ nome?: string; detalhe: string; status?: Edital["status"]; situacao: Edital["situacao"]; etiqueta?: string };

const paraMenu = (e: Edital): ConcursoMenu => ({
  id: e.id,
  status: e.status,
  situacao: e.situacao,
  etiqueta: e.etiqueta,
  sigla: e.orgaoCurto,
  titulo: [e.orgaoCurto, e.cargo, e.banca].filter(Boolean).join(" · "),
  nome: [e.orgaoCurto, e.cargo].filter(Boolean).join(" · "),
  detalhe: [/^\d{2}\/\d{2}\/\d{4}$/.test(e.dataProva) ? `Prova ${e.dataProva.slice(0, 5)}` : "Prova a definir", e.banca || null].filter(Boolean).join(" · "),
});

/**
 * Concurso escolhido pelo aluno e os outros em que ele já tem simulado (liberado, comprado ou feito),
 * para o seletor do painel lateral. Mesma regra do painel: o salvo; sem ele, o do último simulado.
 */
export const concursosDoAluno = cache(async function concursosDoAluno(usuarioId: string): Promise<{ atual: ConcursoMenu | null; lista: ConcursoMenu[] }> {
  const db = await criarClienteServidor();
  const [{ editais }, { data: perfil }, { data: acessos }, { data: tentativas }] = await Promise.all([
    catalogo(),
    db.from("perfis").select("cargo_alvo").eq("id", usuarioId).maybeSingle(),
    db.from("acessos").select("simulado_id").eq("usuario_id", usuarioId),
    db.from("tentativas").select("simulado_id").eq("usuario_id", usuarioId).order("iniciada_em", { ascending: false }),
  ]);
  const cargoDe = (id: string) => editais.find((e) => e.simulados.includes(id))?.id ?? null;
  const recentes = [...(tentativas ?? []), ...(acessos ?? [])].map((t) => cargoDe(t.simulado_id as string)).filter((c): c is string => c != null);
  const salvo = (perfil?.cargo_alvo as string | null) ?? null;
  const atualId = (salvo && editais.some((e) => e.id === salvo) ? salvo : null) ?? recentes[0] ?? null;
  const ids = [...new Set([atualId, ...recentes].filter((c): c is string => c != null))];
  const lista = ids.map((id) => editais.find((e) => e.id === id)).filter((e): e is Edital => e != null).map(paraMenu);
  return { atual: lista.find((c) => c.id === atualId) ?? null, lista };
});
