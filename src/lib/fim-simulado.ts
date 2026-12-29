import "server-only";
import { aprovado, placar, type Regra } from "./aprovacao";
import { cliente } from "./banco";
import { catalogo } from "./catalogo";

/**
 * Dados da tela de fim de simulado e da imagem de compartilhar, a partir da última tentativa
 * entregue do próprio aluno (RLS: cada um lê só as suas). Nada do aluno (nome, e-mail) sai daqui.
 */
export type Fim = {
  simulado: { id: string; titulo: string };
  cargoId: string | null;
  /** "PC PE · Agente de Polícia" */
  rotulo: string;
  orgaoCurto: string;
  cargo: string;
  acertos: number;
  erros: number;
  emBranco: number;
  total: number;
  nota: number;
  /** Certo ou Errado: cada erro desconta 1 ponto; `pontos` = acertos menos esses erros (pode ser negativo). */
  descontaErro: boolean;
  pontos: number;
  duracaoSeg: number | null;
  /** Etiqueta pelo mínimo do edital; null quando o cargo não tem regra confirmada. */
  etiqueta: { aprovado: boolean; pontos: number; max: number; minimo: number; criterio: string } | null;
};

export async function dadosDoFim(usuarioId: string, simuladoId: string): Promise<Fim | null> {
  const db = await cliente();
  if (!db) return null;
  const [{ data: t }, { data: sim }, { editais }, { count: itensCE }] = await Promise.all([
    db
      .from("tentativas")
      .select("id, acertos, erros, em_branco, nota, pontos, duracao_seg")
      .eq("usuario_id", usuarioId)
      .eq("simulado_id", simuladoId)
      .not("entregue_em", "is", null)
      .order("entregue_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db.from("simulados").select("id, titulo, cargo_id, cargos ( regra_aprovacao )").eq("id", simuladoId).maybeSingle(),
    catalogo(),
    db
      .from("simulado_questoes")
      .select("questao_id, questoes!inner ( formato )", { count: "exact", head: true })
      .eq("simulado_id", simuladoId)
      .eq("questoes.formato", "certo_errado"),
  ]);
  if (!t || !sim) return null;
  const edital = editais.find((e) => e.id === sim.cargo_id);
  const acertos = Number(t.acertos ?? 0);
  const erros = Number(t.erros ?? 0);
  const emBranco = Number(t.em_branco ?? 0);
  const regra = (sim.cargos as unknown as { regra_aprovacao: Regra | null } | null)?.regra_aprovacao ?? null;

  let etiqueta: Fim["etiqueta"] = null;
  if (regra) {
    const [{ data: qs }, { data: rs }] = await Promise.all([
      db.from("simulado_questoes").select("questao_id, prova, questoes ( disciplina_id, formato )").eq("simulado_id", simuladoId),
      db.from("respostas").select("questao_id, correta").eq("tentativa_id", t.id).not("letra", "is", null),
    ]);
    const questoes = (qs ?? []).map((q) => ({
      id: q.questao_id as string,
      prova: q.prova as string | null,
      disciplina: (q.questoes as unknown as { disciplina_id: string } | null)?.disciplina_id ?? "",
      penaliza: (q.questoes as unknown as { formato: string } | null)?.formato === "certo_errado",
    }));
    const corretas = new Set((rs ?? []).filter((r) => r.correta).map((r) => r.questao_id as string));
    const erradas = new Set((rs ?? []).filter((r) => !r.correta).map((r) => r.questao_id as string));
    if (questoes.length)
      etiqueta = { aprovado: aprovado(regra, questoes, corretas, erradas), ...placar(regra, questoes, corretas, erradas), criterio: regra.criterio };
  }

  return {
    simulado: { id: sim.id as string, titulo: sim.titulo as string },
    cargoId: (sim.cargo_id as string | null) ?? null,
    rotulo: edital ? `${edital.orgaoCurto} · ${edital.cargo}` : "",
    orgaoCurto: edital?.orgaoCurto ?? "",
    cargo: edital?.cargo ?? "",
    acertos,
    erros,
    emBranco,
    total: acertos + erros + emBranco,
    nota: Math.round(Number(t.nota ?? 0)),
    descontaErro: (itensCE ?? 0) > 0,
    pontos: Number(t.pontos ?? acertos),
    duracaoSeg: t.duracao_seg == null ? null : Number(t.duracao_seg),
    etiqueta,
  };
}

/** Próximo simulado do cargo depois deste (na ordem do catálogo). */
export async function proximoSimulado(cargoId: string, simuladoId: string) {
  const { editais, simulados } = await catalogo();
  const ids = editais.find((e) => e.id === cargoId)?.simulados ?? [];
  const i = ids.indexOf(simuladoId);
  const id = i >= 0 ? ids[i + 1] : undefined;
  return id ? (simulados.find((s) => s.id === id) ?? null) : null;
}
