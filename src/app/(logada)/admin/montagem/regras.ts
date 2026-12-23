/** Receita de um cargo: quantas questões por prova, matéria e dificuldade. */
export type ItemReceita = { prova: string; disciplina_id: string; facil: number; media: number; dificil: number };
export type Receita = { cargo_id: string; banca: string; uf: string; itens: ItemReceita[] };
export const DIFS = ["facil", "media", "dificil"] as const;
export type Dif = (typeof DIFS)[number];
export const NOME_DIF: Record<Dif, string> = { facil: "Fácil", media: "Média", dificil: "Difícil" };

/** Questão do banco candidata a entrar num simulado novo. */
export type Candidata = { id: string; disciplina_id: string; dificuldade: string | null; banca: string; uf: string | null; cargos: string[] };

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();

/**
 * Questões que servem para um item da receita: aprovadas (já filtradas antes), da matéria e dificuldade,
 * que ainda não estão em nenhum simulado do cargo (não repete na trilha), da banca da receita (se houver)
 * e, em Legislação Estadual, só do mesmo estado.
 */
export function servem(c: Candidata, item: ItemReceita, dif: Dif, receita: Pick<Receita, "cargo_id" | "banca" | "uf">) {
  if (c.disciplina_id !== item.disciplina_id || c.dificuldade !== dif) return false;
  if (c.cargos.includes(receita.cargo_id)) return false;
  if (receita.banca && norm(c.banca) !== norm(receita.banca)) return false;
  if (item.disciplina_id === "legislacao-estadual" && receita.uf && c.uf !== receita.uf) return false;
  return true;
}
