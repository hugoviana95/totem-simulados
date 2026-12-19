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
  if (orgaoId && !orgao) erros.push(`simulado.orgaoId "${orgaoId}" não existe na tabela de órgãos (use a sigla em minúsculas, ex.: pcpe, pmesp).`);
  return {
    ...conferencia,
    erros,
    banco: {
      existe: Boolean(simulado),
      publicado: Boolean(simulado?.publicado),
      questoes: count ?? 0,
      orgaoValido: orgaoId ? Boolean(orgao) : null,
      orgaoNome: (orgao?.nome as string | undefined) ?? null,
    },
  };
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
