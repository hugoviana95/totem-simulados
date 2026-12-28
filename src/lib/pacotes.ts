import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type { FaseEdital } from "./dados";
import { criarClienteAdmin } from "./supabase/admin";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabaseConfigurado } from "./supabase/config";

/**
 * Pacote de simulados (Hugo, 28/12/2026): "levar todos com desconto". O pacote é tudo o que ainda está
 * à venda para o aluno naquele cargo, na fase à venda, com config_vendas.desconto_pacote_pct sobre a soma.
 * Com 1 só faltando não há pacote (o aluno compra o avulso).
 * - O Simulado 1 (o grátis da conta, privado.eh_primeiro_do_cargo) entra só se o aluno já usou o grátis
 *   em outro concurso. O visitante vê como quem ainda tem o grátis.
 * - Simulado extra lançado depois entra. Quando o cargo ganha simulado pós-edital, o pré sai de venda.
 * - Quem comprou o pacote pré paga no máximo config_vendas.preco_pos_com_pre_centavos pelo pós.
 *
 * O valor cobrado sai sempre de cotarPacote, no servidor, na hora do pedido; a liberação segue os
 * simulados gravados no pedido (pedidos.simulados_pacote).
 */
export type Config = { descontoPct: number; posComPreCentavos: number };
export type SimuladoDoPacote = { id: string; titulo: string; precoCentavos: number };
export type Pacote = {
  cargoId: string;
  fase: FaseEdital;
  /** Simulados que entram no pacote (os que faltam ao aluno). */
  simulados: SimuladoDoPacote[];
  /** Soma dos avulsos. */
  somaCentavos: number;
  /** Soma menos o desconto. */
  precoCentavos: number;
  /** Desconto do pacote sobre a soma (config_vendas.desconto_pacote_pct). */
  descontoPct: number;
};

const PADRAO: Config = { descontoPct: 10, posComPreCentavos: 1999 };

async function lerConfig(db: SupabaseClient): Promise<Config> {
  const { data } = await db.from("config_vendas").select("desconto_pacote_pct, preco_pos_com_pre_centavos").maybeSingle();
  if (!data) return PADRAO;
  return { descontoPct: data.desconto_pacote_pct, posComPreCentavos: data.preco_pos_com_pre_centavos };
}

/** O que o cargo vende agora: a fase à venda (pós, se existir; senão pré) e os simulados pagos dela. */
type Venda = { config: Config; fase: FaseEdital; simulados: SimuladoDoPacote[]; primeiro: string | null };

async function lerVenda(db: SupabaseClient, cargoId: string): Promise<Venda | null> {
  const [config, { data }] = await Promise.all([
    lerConfig(db),
    db
      .from("simulados")
      .select("id, titulo, gratis, fase, preco_centavos")
      .eq("cargo_id", cargoId)
      .eq("publicado", true)
      .eq("exemplo", false)
      .order("criado_em")
      .order("id"),
  ]);
  const todos = (data ?? []) as { id: string; titulo: string; gratis: boolean; fase: FaseEdital | null; preco_centavos: number }[];
  if (!todos.length) return null;
  const fase: FaseEdital = todos.some((s) => (s.fase ?? "pos-edital") === "pos-edital") ? "pos-edital" : "pre-edital";
  const simulados = todos
    .filter((s) => !s.gratis && (s.fase ?? "pos-edital") === fase)
    .map((s) => ({ id: s.id, titulo: s.titulo, precoCentavos: s.preco_centavos }));
  return { config, fase, simulados, primeiro: todos[0].id };
}

function montar(cargoId: string, venda: Venda, lista: SimuladoDoPacote[]): Pacote | null {
  if (lista.length < 2) return null;
  const soma = lista.reduce((t, s) => t + s.precoCentavos, 0);
  return {
    cargoId,
    fase: venda.fase,
    simulados: lista,
    somaCentavos: soma,
    precoCentavos: Math.round((soma * (100 - venda.config.descontoPct)) / 100),
    descontoPct: venda.config.descontoPct,
  };
}

/**
 * Pacote do cargo como o visitante vê (com o grátis ainda valendo: sem o Simulado 1). Para páginas públicas.
 * `catalogo` traz todos os simulados pagos da fase à venda (para o "Quero mais").
 */
export async function pacoteDoCargo(
  cargoId: string,
): Promise<(Pacote & { posComPreCentavos: number }) | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  if (!supabaseConfigurado) return null;
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false, autoRefreshToken: false } });
  const venda = await lerVenda(db, cargoId);
  if (!venda) return null;
  const pacote = montar(cargoId, venda, venda.simulados.filter((s) => s.id !== venda.primeiro));
  return pacote ? { ...pacote, posComPreCentavos: venda.config.posComPreCentavos } : null;
}

/** Fase à venda do cargo e todos os simulados pagos dela (para saber se o aluno já fez tudo). */
export async function vendaDoCargo(cargoId: string): Promise<{ fase: FaseEdital; ids: string[] } | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  if (!supabaseConfigurado) return null;
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false, autoRefreshToken: false } });
  const venda = await lerVenda(db, cargoId);
  return venda ? { fase: venda.fase, ids: venda.simulados.map((s) => s.id) } : null;
}

export type Cotacao = {
  /** O pacote desta conta: só os simulados que faltam a ela. */
  pacote: Pacote;
  /** Simulados da fase à venda que o aluno já tem (comprados, grátis ou cortesia). */
  jaTem: string[];
  /** Tem o pacote pré-edital e está comprando o pós: preço especial. */
  temPacotePre: boolean;
  /** Valor a pagar. */
  precoCentavos: number;
  posComPreCentavos: number;
};

/**
 * Pacote e preço para este aluno, calculados no servidor. Null se o cargo não vende, se a fase pedida não é a
 * que está à venda, ou se falta menos de 2 simulados.
 */
export async function cotarPacote(usuarioId: string, cargoId: string, fase?: FaseEdital): Promise<Cotacao | null> {
  const db = criarClienteAdmin();
  if (!db) return null;
  const venda = await lerVenda(db, cargoId);
  if (!venda || (fase && fase !== venda.fase)) return null;
  const ids = venda.simulados.map((s) => s.id);
  const [{ data: acessos }, { data: gratis }, { data: pre }] = await Promise.all([
    db.from("acessos").select("simulado_id").eq("usuario_id", usuarioId).in("simulado_id", ids),
    // Mesma regra de public.gratis_disponivel(): já usou o grátis se tem acesso de origem 'gratis' fora do exemplo.
    db.from("acessos").select("simulado_id, simulados!inner(exemplo)").eq("usuario_id", usuarioId).eq("origem", "gratis").eq("simulados.exemplo", false).limit(1),
    venda.fase === "pos-edital"
      ? db.from("pedidos").select("id").eq("usuario_id", usuarioId).eq("status", "pago").eq("tipo", "pacote").eq("cargo_id", cargoId).eq("fase", "pre-edital").limit(1)
      : Promise.resolve({ data: [] as { id: string }[] }),
  ]);
  const jaTem = (acessos ?? []).map((a) => a.simulado_id as string);
  const gratisLivre = (gratis ?? []).length === 0;
  const lista = venda.simulados.filter((s) => !jaTem.includes(s.id) && !(gratisLivre && s.id === venda.primeiro));
  const pacote = montar(cargoId, venda, lista);
  if (!pacote) return null;
  const temPacotePre = (pre ?? []).length > 0;
  const preco = temPacotePre ? Math.min(pacote.precoCentavos, venda.config.posComPreCentavos) : pacote.precoCentavos;
  return { pacote, jaTem, temPacotePre, precoCentavos: preco, posComPreCentavos: venda.config.posComPreCentavos };
}

/** O aluno já entregou todos os simulados da fase à venda (para o botão "Quero mais"). */
export async function terminouPacote(usuarioId: string, ids: string[]): Promise<boolean> {
  const db = criarClienteAdmin();
  if (!db || !ids.length) return false;
  const { data } = await db.from("tentativas").select("simulado_id").eq("usuario_id", usuarioId).in("simulado_id", ids).not("entregue_em", "is", null);
  return new Set((data ?? []).map((t) => t.simulado_id as string)).size >= ids.length;
}
