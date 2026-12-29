import "server-only";
import { supabaseConfigurado } from "./supabase/config";
import { criarClienteServidor } from "./supabase/servidor";
import type { CorteHistorico, FaseEdital, Letra, Materia, Questao, Simulado } from "./dados";
import type { Tentativa } from "./tentativa";

/**
 * Leitura do Supabase para as páginas do aluno.
 * Sem as chaves do Supabase, tudo aqui devolve null e as páginas usam os dados de exemplo (lib/dados).
 */

type Db = Awaited<ReturnType<typeof criarClienteServidor>>;

export type LinhaSimulado = {
  id: string;
  titulo: string;
  duracao_min: number;
  gratis: boolean;
  preco_centavos: number;
  lancamento: string | null;
  fase: FaseEdital;
  exemplo: boolean;
  detalhes: { materias?: { id: string; nome: string; questoes: number }[] } | null;
  cargos: {
    nome: string;
    data_prova: string | null;
    concursos: { orgao: string; orgao_curto: string; orgaos: { nome_curto: string | null } | null; bancas: { nome: string } | null } | null;
    notas_corte: {
      ano: number;
      cargo: string;
      nota: number;
      maximo: number;
      desconto_por_erro: number;
      criterio: string | null;
      fonte_nome: string | null;
      fonte_url: string | null;
    }[];
  } | null;
};

export const COLUNAS_SIMULADO = `id, titulo, duracao_min, gratis, preco_centavos, lancamento, fase, exemplo, detalhes,
  cargos ( nome, data_prova, concursos ( orgao, orgao_curto, orgaos ( nome_curto ), bancas ( nome ) ),
    notas_corte ( ano, cargo, nota, maximo, desconto_por_erro, criterio, fonte_nome, fonte_url ) )`;

export function dataBr(iso: string | null) {
  if (!iso) return "[DATA]";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/** subtopicos: chave `simulado|disciplina` → nomes dos subtópicos (lidos com a RPC subtopicos_simulados). */
export function paraSimulado(l: LinhaSimulado, participantes: number, subtopicos?: Map<string, string[]>): Simulado {
  const cargo = l.cargos;
  const c = cargo?.concursos;
  const materias: Materia[] = (l.detalhes?.materias ?? []).map((m) => ({
    nome: m.nome,
    questoes: m.questoes,
    subtopicos: subtopicos?.get(`${l.id}|${m.id}`),
  }));
  const cortes: CorteHistorico[] = (cargo?.notas_corte ?? [])
    .map((n) => ({
      ano: n.ano,
      cargo: n.cargo,
      nota: Number(n.nota),
      maximo: Number(n.maximo),
      descontoPorErro: Number(n.desconto_por_erro),
      criterio: n.criterio ?? "",
      fonte: { nome: n.fonte_nome ?? "", url: n.fonte_url ?? "" },
    }))
    .sort((a, b) => b.ano - a.ano)
    // Hugo (22/12): só a nota de corte mais recente do cargo aparece e entra nas comparações.
    .slice(0, 1);
  return {
    id: l.id,
    concurso: c && cargo ? `${c.orgao} · ${cargo.nome.split(" ")[0]}` : l.titulo,
    concursoCurto: c && cargo ? `${c.orgaos?.nome_curto || c.orgao_curto} ${cargo.nome.split(" ")[0]}` : "",
    banca: c?.bancas?.nome ?? "",
    titulo: l.titulo,
    dataProva: dataBr(cargo?.data_prova ?? null),
    duracaoMin: l.duracao_min,
    materias,
    status: l.gratis ? "gratis" : "pago",
    preco: l.preco_centavos / 100,
    lancamento: l.lancamento ? dataBr(l.lancamento) : undefined,
    participantes,
    cortes: cortes.length ? cortes : undefined,
    fase: l.fase,
    exemplo: l.exemplo || undefined,
  };
}

async function participantes(db: Db): Promise<Map<string, number>> {
  const { data } = await db.rpc("participantes_simulados");
  return new Map(((data ?? []) as { simulado_id: string; participantes: number }[]).map((p) => [p.simulado_id, p.participantes]));
}

export async function cliente(): Promise<Db | null> {
  return supabaseConfigurado ? criarClienteServidor() : null;
}

/** Simulado publicado no banco, ou null (não existe no banco ou Supabase não configurado). */
export async function simuladoDoBanco(id: string): Promise<{ simulado: Simulado } | null> {
  const db = await cliente();
  if (!db) return null;
  const { data } = await db.from("simulados").select(COLUNAS_SIMULADO).eq("id", id).maybeSingle();
  if (!data) return null;
  const l = data as unknown as LinhaSimulado;
  const p = await participantes(db);
  return { simulado: paraSimulado(l, p.get(id) ?? 0) };
}

/** Simulados publicados (para o painel). */
export async function simuladosDoBanco(db: Db): Promise<Simulado[]> {
  const { data } = await db.from("simulados").select(COLUNAS_SIMULADO).order("criado_em");
  const p = await participantes(db);
  return ((data ?? []) as unknown as LinhaSimulado[]).map((l) => paraSimulado(l, p.get(l.id) ?? 0));
}

export async function temAcesso(db: Db, usuarioId: string, simuladoId: string) {
  const { data } = await db
    .from("acessos")
    .select("simulado_id")
    .eq("usuario_id", usuarioId)
    .eq("simulado_id", simuladoId)
    .maybeSingle();
  return Boolean(data);
}

type LinhaQuestao = {
  id: string;
  numero: number;
  prova: string | null;
  disciplina_id: string;
  formato: Questao["formato"] | null;
  enunciado: string;
  disciplinas: { nome: string } | null;
  assuntos: { codigo: string; item_edital: string | null; nome: string; subtopicos: { nome: string } | null } | null;
  textos_base: { id: string; titulo: string; conteudo: string; fonte: string | null } | null;
  alternativas: { letra: Letra; texto: string }[];
};

/** Questões do simulado sem gabarito (a RLS só devolve se o aluno liberou o simulado). */
export async function questoesDoBanco(db: Db, simuladoId: string): Promise<Questao[]> {
  // Pela ligação simulado_questoes: a mesma questão pode estar em vários simulados (número e prova vêm da ligação).
  const { data, error } = await db
    .from("simulado_questoes")
    .select(
      "numero, prova, questoes ( id, numero, prova, disciplina_id, formato, enunciado, disciplinas ( nome ), assuntos ( codigo, item_edital, nome, subtopicos ( nome ) ), textos_base ( id, titulo, conteudo, fonte ), alternativas ( letra, texto ) )",
    )
    .eq("simulado_id", simuladoId)
    .order("numero");
  if (error) throw error;
  const linhas = ((data ?? []) as unknown as { numero: number; prova: string | null; questoes: LinhaQuestao | null }[])
    .filter((l) => l.questoes)
    .map((l) => ({ ...l.questoes!, numero: l.numero, prova: l.prova ?? l.questoes!.prova }));
  return linhas.map((q) => ({
    id: q.id,
    numero: q.numero,
    prova: q.prova ?? undefined,
    materia: q.disciplinas?.nome ?? q.disciplina_id,
    disciplinaId: q.disciplina_id,
    formato: q.formato ?? undefined,
    assunto: q.assuntos ? { id: q.assuntos.codigo, itemEdital: q.assuntos.item_edital ?? "", nome: q.assuntos.nome, subtopico: q.assuntos.subtopicos?.nome } : undefined,
    enunciado: q.enunciado,
    alternativas: [...q.alternativas].sort((a, b) => a.letra.localeCompare(b.letra)),
    textoBase: q.textos_base ? { ...q.textos_base, fonte: q.textos_base.fonte ?? "" } : undefined,
    gabarito: "A", // não vem do banco antes da entrega; a prova não usa
    comentario: "",
  }));
}

type LinhaTentativa = {
  id: string;
  iniciada_em: string;
  entregue_em: string | null;
  respostas: { questao_id: string; letra: Letra | null; revisar: boolean; tempo_seg: number }[];
};

/** Converte a tentativa do banco para o formato que a prova e o resultado usam (por número da questão). */
export function paraTentativa(t: LinhaTentativa, questoes: Pick<Questao, "id" | "numero">[]): Tentativa {
  const numero = new Map(questoes.map((q) => [q.id, q.numero]));
  const tentativa: Tentativa = {
    inicio: Date.parse(t.iniciada_em),
    respostas: {},
    revisar: [],
    tempos: {},
    entregueEm: t.entregue_em ? Date.parse(t.entregue_em) : undefined,
  };
  for (const r of t.respostas) {
    const n = numero.get(r.questao_id);
    if (n == null) continue;
    if (r.letra) tentativa.respostas[n] = r.letra;
    if (r.revisar) tentativa.revisar.push(n);
    if (r.tempo_seg) tentativa.tempos![n] = r.tempo_seg * 1000;
  }
  return tentativa;
}

/**
 * Descarta as tentativas abertas (não entregues) do aluno neste simulado.
 * Sair da prova no meio perde tudo: uma tentativa aberta aqui foi abandonada
 * (aba fechada ou recarregada sem o descarte chegar ao servidor).
 */
export async function descartarTentativasAbertas(db: Db, usuarioId: string, simuladoId: string) {
  const { data } = await db
    .from("tentativas")
    .select("id")
    .eq("usuario_id", usuarioId)
    .eq("simulado_id", simuladoId)
    .is("entregue_em", null);
  for (const t of data ?? []) {
    const { error } = await db.rpc("descartar_tentativa", { p_tentativa: t.id });
    if (error) throw error;
  }
}

/** Há tentativa aberta deste simulado começada há menos de `minutos` (relógio do banco no início)? */
export async function temTentativaNoTempo(db: Db, usuarioId: string, simuladoId: string, minutos: number) {
  const { data } = await db
    .from("tentativas")
    .select("iniciada_em")
    .eq("usuario_id", usuarioId)
    .eq("simulado_id", simuladoId)
    .is("entregue_em", null)
    .maybeSingle();
  return Boolean(data && Date.now() - Date.parse(data.iniciada_em) < minutos * 60_000);
}

/** Abre (ou retoma) a tentativa em andamento do aluno. */
export async function iniciarTentativa(db: Db, simuladoId: string) {
  const { data, error } = await db.rpc("iniciar_tentativa", { p_simulado: simuladoId });
  if (error) throw error;
  const t = data as { id: string };
  const { data: completa, error: e2 } = await db
    .from("tentativas")
    .select("id, iniciada_em, entregue_em, respostas ( questao_id, letra, revisar, tempo_seg )")
    .eq("id", t.id)
    .single();
  if (e2) throw e2;
  return completa as unknown as LinhaTentativa;
}

/** Última tentativa entregue do aluno no simulado, com o gabarito comentado. */
export async function resultadoDoBanco(db: Db, usuarioId: string, simuladoId: string) {
  const { data: t } = await db
    .from("tentativas")
    .select("id, iniciada_em, entregue_em, respostas ( questao_id, letra, revisar, tempo_seg )")
    .eq("usuario_id", usuarioId)
    .eq("simulado_id", simuladoId)
    .not("entregue_em", "is", null)
    .order("entregue_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!t) return null;

  const questoes = await questoesDoBanco(db, simuladoId);
  const { data: correcao, error } = await db.rpc("correcao_tentativa", { p_tentativa: t.id });
  if (error) throw error;
  const porId = new Map(
    ((correcao ?? []) as { questao_id: string; gabarito: Letra; comentario: string | null; justificativas: Record<Letra, string> }[]).map(
      (c) => [c.questao_id, c],
    ),
  );
  const corrigidas: Questao[] = questoes.map((q) => {
    const c = porId.get(q.id!);
    return { ...q, gabarito: c?.gabarito ?? q.gabarito, comentario: c?.comentario ?? "", justificativas: c?.justificativas };
  });
  return { tentativa: paraTentativa(t as unknown as LinhaTentativa, questoes), questoes: corrigidas };
}
