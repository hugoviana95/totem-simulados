"use server";

import { refresh, updateTag } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { candidatas } from "./candidatas";
import { DIFS, servem, type ItemReceita, type Receita } from "./regras";

const SEM_CHAVE = "Falta a SUPABASE_SECRET_KEY no servidor.";

function limpar(itens: ItemReceita[]): ItemReceita[] {
  const n = (v: unknown) => Math.max(0, Math.min(200, Math.floor(Number(v) || 0)));
  return itens
    .filter((i) => i.disciplina_id)
    .map((i) => ({ prova: String(i.prova || "P1").slice(0, 10), disciplina_id: String(i.disciplina_id), facil: n(i.facil), media: n(i.media), dificil: n(i.dificil) }));
}

export async function salvarReceita(r: Receita): Promise<{ erro?: string }> {
  await exigirAdmin();
  const db = criarClienteAdmin();
  if (!db) return { erro: SEM_CHAVE };
  const { error } = await db.from("receitas").upsert({
    cargo_id: r.cargo_id,
    banca: r.banca.trim() || null,
    uf: r.uf.trim().toUpperCase() || null,
    itens: limpar(r.itens),
    atualizado_em: new Date().toISOString(),
  });
  if (error) return { erro: `Não foi possível salvar: ${error.message}` };
  refresh();
  return {};
}

/**
 * Monta um simulado novo (rascunho, não publicado) com a receita salva do cargo, sorteando entre as aprovadas.
 * Igual para todos os alunos: as questões ficam fixas na ligação simulado_questoes.
 */
export async function montarSimulado(cargoId: string, opcoes: { duracaoMin: number; fase: "pre-edital" | "pos-edital" }): Promise<{ erro?: string; id?: string }> {
  await exigirAdmin();
  const db = criarClienteAdmin();
  if (!db) return { erro: SEM_CHAVE };
  const [{ data: rec }, { data: cargo }, { data: existentes }] = await Promise.all([
    db.from("receitas").select("cargo_id, banca, uf, itens").eq("cargo_id", cargoId).maybeSingle(),
    db.from("cargos").select("id, concurso_id").eq("id", cargoId).maybeSingle(),
    db.from("simulados").select("id").eq("cargo_id", cargoId),
  ]);
  if (!cargo) return { erro: "Cargo não encontrado." };
  if (!rec || !(rec.itens as ItemReceita[]).length) return { erro: "Salve a receita antes de montar." };
  const receita: Receita = { cargo_id: cargoId, banca: rec.banca ?? "", uf: rec.uf ?? "", itens: rec.itens as ItemReceita[] };

  const todas = await candidatas(db);
  const usadas = new Set<string>();
  const escolha: { id: string; prova: string }[] = [];
  const itens = [...receita.itens].sort((a, b) => a.prova.localeCompare(b.prova));
  for (const item of itens)
    for (const dif of DIFS) {
      const pool = todas.filter((c) => !usadas.has(c.id) && servem(c, item, dif, receita));
      if (pool.length < item[dif]) return { erro: "Faltam questões aprovadas em algum item da receita. Confira a tabela." };
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      for (const c of pool.slice(0, item[dif])) {
        usadas.add(c.id);
        escolha.push({ id: c.id, prova: item.prova });
      }
    }
  if (!escolha.length) return { erro: "A receita está vazia." };

  const n = (existentes ?? []).length + 1;
  let id = `${cargoId}-${n}`;
  for (let k = n; (existentes ?? []).some((s) => s.id === id); k++) id = `${cargoId}-${k + 1}`;
  const { error: e1 } = await db.from("simulados").insert({
    id,
    concurso_id: cargo.concurso_id,
    cargo_id: cargoId,
    titulo: `Simulado ${n}`,
    duracao_min: Math.max(10, Math.floor(opcoes.duracaoMin) || 240),
    fase: opcoes.fase,
    publicado: false,
    gratis: false,
  });
  if (e1) return { erro: `Não foi possível criar o simulado: ${e1.message}` };
  const { error: e2 } = await db
    .from("simulado_questoes")
    .insert(escolha.map((q, i) => ({ simulado_id: id, questao_id: q.id, numero: i + 1, prova: q.prova })));
  if (e2) {
    await db.from("simulados").delete().eq("id", id).eq("publicado", false);
    return { erro: `Não foi possível ligar as questões: ${e2.message}` };
  }
  updateTag("catalogo");
  refresh();
  return { id };
}
