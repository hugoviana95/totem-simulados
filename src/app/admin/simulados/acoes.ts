"use server";

import { updateTag } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { conferirArquivo, lerJson, type ConferenciaArquivo } from "@/lib/simulado-arquivo";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export type NoBanco = {
  /** O simulado já existe? Então a importação atualiza (questões pelo id; nada é apagado). */
  existe: boolean;
  publicado: boolean;
  questoes: number;
  /** null = o arquivo não traz orgaoId. */
  orgaoValido: boolean | null;
  orgaoNome: string | null;
};

export type Conferencia = ConferenciaArquivo & { banco: NoBanco | null };

const SEM_CHAVE = "Falta a SUPABASE_SECRET_KEY no servidor (variáveis da Vercel).";

/** Confere o arquivo e diz o que já existe no banco. Não grava nada. */
export async function conferirSimulado(conteudo: string): Promise<Conferencia> {
  await exigirAdmin();
  const { json, erro } = lerJson(conteudo);
  if (erro) return { erros: [erro], avisos: [], resumo: null, banco: null };
  const conferencia = conferirArquivo(json);
  const db = criarClienteAdmin();
  if (!db) return { ...conferencia, erros: [...conferencia.erros, SEM_CHAVE], banco: null };
  if (!conferencia.resumo?.id) return { ...conferencia, banco: null };

  const { id, orgaoId } = conferencia.resumo;
  const [{ data: simulado }, { count }, { data: orgao }] = await Promise.all([
    db.from("simulados").select("publicado").eq("id", id).maybeSingle(),
    db.from("questoes").select("id", { count: "exact", head: true }).eq("simulado_id", id),
    orgaoId ? db.from("orgaos").select("nome").eq("id", orgaoId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const erros = [...conferencia.erros];
  const avisos = [...conferencia.avisos];
  await conferirMaterias(db, json, erros, avisos);
  if (orgaoId && !orgao) erros.push(`simulado.orgaoId "${orgaoId}" não existe na tabela de órgãos (use a sigla em minúsculas, ex.: pcpe, pmesp).`);
  return {
    ...conferencia,
    erros,
    avisos,
    banco: {
      existe: Boolean(simulado),
      publicado: Boolean(simulado?.publicado),
      questoes: count ?? 0,
      orgaoValido: orgaoId ? Boolean(orgao) : null,
      orgaoNome: (orgao?.nome as string | undefined) ?? null,
    },
  };
}

type Disciplina = { id?: unknown; nome?: unknown };

/**
 * Matérias só da lista oficial (tabela disciplinas). Id ou nome/apelido conhecido vira o id oficial
 * (avisa a troca); o que não bate com nada é erro, para não nascer "Português" ao lado de "Língua Portuguesa".
 */
async function conferirMaterias(
  db: NonNullable<ReturnType<typeof criarClienteAdmin>>,
  json: unknown,
  erros: string[],
  avisos: string[],
) {
  const questoes = (json as { questoes?: { disciplina?: Disciplina }[] })?.questoes;
  if (!Array.isArray(questoes)) return;
  const pares = new Map<string, { id: string | null; nome: string | null }>();
  for (const q of questoes) {
    const id = typeof q?.disciplina?.id === "string" ? q.disciplina.id : null;
    const nome = typeof q?.disciplina?.nome === "string" ? q.disciplina.nome : null;
    pares.set(`${id}\u0000${nome}`, { id, nome });
  }
  const { data: oficiais } = await db.from("disciplinas").select("id, nome").order("nome");
  const nomeOficial = new Map((oficiais ?? []).map((d) => [d.id as string, d.nome as string]));
  const fora: string[] = [];
  for (const { id, nome } of pares.values()) {
    const { data: oficial } = await db.rpc("resolver_disciplina", { p_id: id, p_nome: nome });
    if (!oficial) {
      fora.push(nome ?? id ?? "(sem matéria)");
    } else if (oficial !== id || nomeOficial.get(oficial) !== nome) {
      avisos.push(`Matéria "${nome ?? id}" (id ${id ?? "vazio"}) será gravada como ${nomeOficial.get(oficial)} (${oficial}).`);
    }
  }
  if (fora.length > 0) {
    erros.push(
      `Matéria fora da lista oficial: ${fora.join(", ")}. Use um destes ids: ${[...nomeOficial.keys()].join(", ")}. ` +
        "Se a matéria for nova mesmo, peça para cadastrá-la.",
    );
  }
}

export type ResultadoImportacao = { ok: true; id: string; publicado: boolean } | { ok: false; erro: string };

/** Importa (ou atualiza) o simulado. Confere tudo de novo antes de gravar. */
export async function importarSimulado(conteudo: string, publicar: boolean): Promise<ResultadoImportacao> {
  await exigirAdmin();
  const conferencia = await conferirSimulado(conteudo);
  if (conferencia.erros.length > 0) return { ok: false, erro: conferencia.erros[0] };
  const db = criarClienteAdmin();
  if (!db) return { ok: false, erro: SEM_CHAVE };

  const { data, error } = await db.rpc("importar_simulado", { p_arquivo: JSON.parse(conteudo), p_publicar: publicar });
  if (error) return { ok: false, erro: `O banco recusou a importação: ${error.message}` };
  // Página inicial e /simulados leem o catálogo em cache: atualiza já.
  updateTag("catalogo");
  return { ok: true, id: data as string, publicado: publicar || Boolean(conferencia.banco?.publicado) };
}
