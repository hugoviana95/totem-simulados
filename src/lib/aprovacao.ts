/**
 * Etiqueta "Aprovado" / "Reprovado" em Meus simulados (pedido do Hugo, 22/12/2026).
 * Critério: nota de corte do cargo, quando há; senão o mínimo da objetiva do edital
 * (fonte: /mnt/project-files/fichas/notas-minimas.md). Fica no banco, em cargos.regra_aprovacao.
 * Sem regra confirmada, sem etiqueta.
 * "Aprovado" só quando TODAS as exigências da regra são atingidas.
 */

export type Regra = {
  /** Texto mostrado junto da etiqueta. */
  criterio: string;
  /** Peso por prova (P1, P2...). Sem peso = 1. */
  pesos?: Record<string, number>;
  /** Peso por disciplina (id), quando o edital dá valor por matéria. Vale sobre o peso da prova. */
  pesosDisciplina?: Record<string, number>;
  /**
   * Junta disciplinas que o edital trata como uma só matéria (id → nome da matéria),
   * para a regra de não zerar. Ex.: história e geografia = "História e Geografia do Acre".
   */
  materias?: Record<string, string>;
  /** Fração mínima dos pontos totais. */
  minTotal: number;
  /** Fração mínima dos pontos em cada prova. */
  minProva?: number;
  /** Nenhuma disciplina zerada (em todas as provas, ou só nas listadas). */
  semZerar?: true | string[];
  /** Mínimo de acertos por prova. */
  minAcertosProva?: Record<string, number>;
};

export type QuestaoRegra = { id: string; prova: string | null; disciplina: string };

/** true = aprovado, false = reprovado. `corretas` = ids das questões acertadas na tentativa. */
export function aprovado(regra: Regra, questoes: QuestaoRegra[], corretas: Set<string>): boolean {
  const peso = (q: QuestaoRegra) => regra.pesosDisciplina?.[q.disciplina] ?? regra.pesos?.[q.prova ?? ""] ?? 1;
  const materia = (d: string) => regra.materias?.[d] ?? d;
  const somar = (lista: QuestaoRegra[]) =>
    lista.reduce((a, q) => ({ max: a.max + peso(q), pts: a.pts + (corretas.has(q.id) ? peso(q) : 0) }), { max: 0, pts: 0 });
  const total = somar(questoes);
  if (total.max === 0 || total.pts < regra.minTotal * total.max - 1e-9) return false;
  const provas = [...new Set(questoes.map((q) => q.prova ?? ""))];
  for (const p of provas) {
    const daProva = questoes.filter((q) => (q.prova ?? "") === p);
    if (regra.minProva != null) {
      const s = somar(daProva);
      if (s.pts < regra.minProva * s.max - 1e-9) return false;
    }
    const minAc = regra.minAcertosProva?.[p];
    if (minAc != null && daProva.filter((q) => corretas.has(q.id)).length < minAc) return false;
    if (regra.semZerar === true || regra.semZerar?.includes(p)) {
      for (const m of new Set(daProva.map((q) => materia(q.disciplina))))
        if (!daProva.some((q) => materia(q.disciplina) === m && corretas.has(q.id))) return false;
    }
  }
  return true;
}

/** Pontos da tentativa e mínimo do edital (minTotal), na escala da regra (com pesos). */
export function placar(regra: Regra, questoes: QuestaoRegra[], corretas: Set<string>) {
  const peso = (q: QuestaoRegra) => regra.pesosDisciplina?.[q.disciplina] ?? regra.pesos?.[q.prova ?? ""] ?? 1;
  const max = questoes.reduce((t, q) => t + peso(q), 0);
  const pontos = questoes.reduce((t, q) => t + (corretas.has(q.id) ? peso(q) : 0), 0);
  return { pontos, max, minimo: Math.ceil(regra.minTotal * max - 1e-9) };
}
