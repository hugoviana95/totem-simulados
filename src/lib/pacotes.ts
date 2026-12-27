import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type { FaseEdital } from "./dados";
import { criarClienteAdmin } from "./supabase/admin";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabaseConfigurado } from "./supabase/config";

/**
 * Pacotes de simulados (Hugo, 27/12/2026). Um cargo tem até um pacote por fase (pré e pós-edital):
 * os primeiros simulados pagos daquela fase, sem o Simulado 1 (o grátis da conta). Simulado extra
 * lançado depois fica fora do pacote e é vendido à parte. Quando o cargo ganha pacote pós-edital,
 * o pré deixa de ser vendido (quem comprou continua com acesso).
 *
 * Preços em config_vendas (muda no banco, sem deploy). O valor cobrado sai sempre de cotarPacote,
 * no servidor, nunca do navegador.
 */
export type Config = { descontoPct: number; posComPreCentavos: number; porPacote: number };
export type SimuladoDoPacote = { id: string; titulo: string; precoCentavos: number };
export type Pacote = {
  cargoId: string;
  fase: FaseEdital;
  simulados: SimuladoDoPacote[];
  /** Soma dos avulsos. */
  somaCentavos: number;
  /** Preço do pacote para quem não tem nada dele. */
  precoCentavos: number;
  /** Desconto do pacote sobre a soma (config_vendas.desconto_pacote_pct). */
  descontoPct: number;
};

const PADRAO: Config = { descontoPct: 10, posComPreCentavos: 1999, porPacote: 3 };

async function lerConfig(db: SupabaseClient): Promise<Config> {
  const { data } = await db.from("config_vendas").select("desconto_pacote_pct, preco_pos_com_pre_centavos, simulados_por_pacote").maybeSingle();
  if (!data) return PADRAO;
  return { descontoPct: data.desconto_pacote_pct, posComPreCentavos: data.preco_pos_com_pre_centavos, porPacote: data.simulados_por_pacote };
}

async function lerPacotes(db: SupabaseClient, cargoId: string): Promise<{ config: Config; pacotes: Pacote[] }> {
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
  const primeiro = todos[0]?.id; // o grátis da conta (privado.eh_primeiro_do_cargo)
  const pagos = todos.filter((s) => s.id !== primeiro && !s.gratis);
  const montar = (fase: FaseEdital): Pacote | null => {
    const lista = pagos.filter((s) => (s.fase ?? "pos-edital") === fase).slice(0, config.porPacote);
    if (lista.length < config.porPacote) return null;
    const soma = lista.reduce((t, s) => t + s.preco_centavos, 0);
    return {
      cargoId,
      fase,
      simulados: lista.map((s) => ({ id: s.id, titulo: s.titulo, precoCentavos: s.preco_centavos })),
      somaCentavos: soma,
      precoCentavos: Math.round((soma * (100 - config.descontoPct)) / 100),
      descontoPct: config.descontoPct,
    };
  };
  const pos = montar("pos-edital");
  const pre = pos ? null : montar("pre-edital");
  return { config, pacotes: [pre, pos].filter((p): p is Pacote => p != null) };
}

/** Pacote à venda do cargo (no máximo um: o pós-edital, se existir; senão o pré). Para páginas públicas. */
export async function pacoteDoCargo(cargoId: string): Promise<(Pacote & { posComPreCentavos: number }) | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  if (!supabaseConfigurado) return null;
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false, autoRefreshToken: false } });
  const { config, pacotes } = await lerPacotes(db, cargoId);
  return pacotes[0] ? { ...pacotes[0], posComPreCentavos: config.posComPreCentavos } : null;
}

export type Cotacao = {
  pacote: Pacote;
  /** Simulados do pacote que o aluno já tem (comprados, grátis ou cortesia). */
  jaTem: string[];
  /** O que o aluno já pagou em simulados avulsos do pacote, descontado do preço. */
  abatidoCentavos: number;
  /** Tem o pacote pré-edital e está comprando o pós: preço especial. */
  temPacotePre: boolean;
  /** Valor a pagar. */
  precoCentavos: number;
};

/** Preço do pacote para este aluno, calculado no servidor. Null se não está à venda ou se ele já tem tudo. */
export async function cotarPacote(usuarioId: string, cargoId: string, fase: FaseEdital): Promise<Cotacao | null> {
  const db = criarClienteAdmin();
  if (!db) return null;
  const { config, pacotes } = await lerPacotes(db, cargoId);
  const pacote = pacotes.find((p) => p.fase === fase);
  if (!pacote) return null;
  const ids = pacote.simulados.map((s) => s.id);
  const [{ data: acessos }, { data: avulsos }, { data: pre }] = await Promise.all([
    db.from("acessos").select("simulado_id").eq("usuario_id", usuarioId).in("simulado_id", ids),
    db.from("pedidos").select("valor_centavos").eq("usuario_id", usuarioId).eq("status", "pago").eq("tipo", "avulso").in("simulado_id", ids),
    fase === "pos-edital"
      ? db.from("pedidos").select("id").eq("usuario_id", usuarioId).eq("status", "pago").eq("tipo", "pacote").eq("cargo_id", cargoId).eq("fase", "pre-edital").limit(1)
      : Promise.resolve({ data: [] as { id: string }[] }),
  ]);
  const jaTem = (acessos ?? []).map((a) => a.simulado_id as string);
  if (jaTem.length >= ids.length) return null;
  const temPacotePre = (pre ?? []).length > 0;
  const base = temPacotePre ? Math.min(pacote.precoCentavos, config.posComPreCentavos) : pacote.precoCentavos;
  const abatido = (avulsos ?? []).reduce((t, p) => t + (p.valor_centavos as number), 0);
  const preco = base - abatido;
  if (preco <= 0) return null;
  return { pacote, jaTem, abatidoCentavos: abatido, temPacotePre, precoCentavos: preco };
}

/** Simulados do pacote que o aluno já entregou ao menos uma vez (para o botão "Quero mais"). */
export async function terminouPacote(usuarioId: string, pacote: Pacote): Promise<boolean> {
  const db = criarClienteAdmin();
  if (!db) return false;
  const ids = pacote.simulados.map((s) => s.id);
  const { data } = await db.from("tentativas").select("simulado_id").eq("usuario_id", usuarioId).in("simulado_id", ids).not("entregue_em", "is", null);
  return new Set((data ?? []).map((t) => t.simulado_id as string)).size >= ids.length;
}
