"use server";

import { refresh, updateTag } from "next/cache";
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

/** Publica ou tira do ar (rascunho). Rascunho some para todos os alunos (RLS); acessos e tentativas ficam guardados. */
export async function alternarPublicacao(formData: FormData) {
  await exigirAdmin();
  const db = criarClienteAdmin();
  const id = String(formData.get("id") ?? "");
  if (!db || !id) return;
  await db
    .from("simulados")
    .update({ publicado: formData.get("publicar") === "1", atualizado_em: new Date().toISOString() })
    .eq("id", id);
  updateTag("catalogo");
  refresh();
}

export type ResultadoLiberacao = { ok: boolean; mensagem: string } | null;

/** Dá acesso de cortesia (Pix manual, brinde) a um aluno pelo e-mail da conta. */
export async function liberarAcesso(_anterior: ResultadoLiberacao, formData: FormData): Promise<ResultadoLiberacao> {
  await exigirAdmin();
  const db = criarClienteAdmin();
  if (!db) return { ok: false, mensagem: SEM_CHAVE };
  const simulado = String(formData.get("simulado") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@")) return { ok: false, mensagem: "Digite o e-mail da conta do aluno." };

  const { data: perfil } = await db.from("perfis").select("id, nome, email").ilike("email", email).maybeSingle();
  if (!perfil) return { ok: false, mensagem: `Nenhuma conta com o e-mail ${email}. O aluno precisa se cadastrar antes.` };
  const { data: existente } = await db
    .from("acessos")
    .select("origem")
    .eq("usuario_id", perfil.id)
    .eq("simulado_id", simulado)
    .maybeSingle();
  if (existente) return { ok: false, mensagem: `${perfil.email} já tem acesso a este simulado.` };

  const { error } = await db.from("acessos").insert({ usuario_id: perfil.id, simulado_id: simulado, origem: "cortesia" });
  if (error) return { ok: false, mensagem: `O banco recusou: ${error.message}` };
  refresh();
  return { ok: true, mensagem: `Acesso liberado para ${perfil.nome ?? perfil.email}.` };
}

/** Tira o acesso. As tentativas já feitas continuam guardadas. */
export async function revogarAcesso(formData: FormData) {
  await exigirAdmin();
  const db = criarClienteAdmin();
  const usuario = String(formData.get("usuario") ?? "");
  const simulado = String(formData.get("simulado") ?? "");
  if (!db || !usuario || !simulado) return;
  await db.from("acessos").delete().eq("usuario_id", usuario).eq("simulado_id", simulado);
  refresh();
}

/** Liga o simulado ao produto da Hotmart (id do produto e link do checkout). */
export async function salvarHotmart(formData: FormData) {
  await exigirAdmin();
  const db = criarClienteAdmin();
  const simulado = String(formData.get("simulado") ?? "");
  const produto = String(formData.get("produto") ?? "").trim();
  let checkout = String(formData.get("checkout") ?? "").trim();
  if (!db || !simulado) return;
  if (checkout && !/^https:\/\/[^\s]+$/.test(checkout)) checkout = "";
  await db
    .from("simulados")
    .update({ hotmart_produto_id: produto || null, hotmart_checkout: checkout || null })
    .eq("id", simulado);
  refresh();
}

/** Produto geral da Hotmart, usado por todo simulado pago sem produto próprio. */
export async function salvarHotmartGeral(formData: FormData) {
  await exigirAdmin();
  const db = criarClienteAdmin();
  if (!db) return;
  const produto = String(formData.get("produto") ?? "").trim();
  let checkout = String(formData.get("checkout") ?? "").trim();
  if (checkout && !/^https:\/\/[^\s]+$/.test(checkout)) checkout = "";
  await db.from("configuracoes").upsert([
    { chave: "hotmart_produto", valor: produto || null },
    { chave: "hotmart_checkout", valor: checkout || null },
  ]);
  refresh();
}
