/**
 * Etiqueta "Aprovado" / "Reprovado" em Meus simulados (pedido do Hugo, 22/12/2026).
 * Critério: nota de corte do cargo, quando há; senão o mínimo da objetiva do edital
 * (fonte: /mnt/project-files/fichas/notas-minimas.md). Sem regra confirmada, sem etiqueta.
 * "Aprovado" só quando TODAS as exigências da regra são atingidas.
 */

export type Regra = {
  /** Texto mostrado junto da etiqueta. */
  criterio: string;
  /** Peso por prova (P1, P2...). Sem peso = 1. */
  pesos?: Record<string, number>;
  /** Fração mínima dos pontos totais. */
  minTotal: number;
  /** Fração mínima dos pontos em cada prova. */
  minProva?: number;
  /** Nenhuma disciplina zerada (em todas as provas, ou só nas listadas). */
  semZerar?: true | string[];
  /** Mínimo de acertos por prova. */
  minAcertosProva?: Record<string, number>;
};

const REGRAS: { prefixo: string; regra: Regra }[] = [
  { prefixo: "pcpe-2026-agente-", regra: { criterio: "nota de corte 2023: 42 de 60", minTotal: 42 / 60 } },
  { prefixo: "pcpe-2026-escrivao-", regra: { criterio: "mínimo do edital: 30 de 60", minTotal: 0.5 } },
  {
    prefixo: "pc-ac-2026-investigador-",
    regra: {
      criterio: "mínimo do edital: 80 de 160 pontos, sem zerar matéria",
      pesos: { P3: 2 },
      minTotal: 0.5,
      semZerar: ["P1", "P2"],
      minAcertosProva: { P3: 1 },
    },
  },
  { prefixo: "pm-sp-2027-aluno-soldado-", regra: { criterio: "mínimo do edital: 50%", minTotal: 0.5 } },
  { prefixo: "ppen-pe-2026-policial-penal-", regra: { criterio: "mínimo do edital: 50%", minTotal: 0.5 } },
  { prefixo: "pmerj-cfo-2027-oficial-cfo-", regra: { criterio: "mínimo do edital: 60%, sem zerar matéria", minTotal: 0.6, semZerar: true } },
  {
    prefixo: "cbmpe-2026-soldado-",
    regra: { criterio: "mínimo do edital: 30% no total e em cada prova, sem zerar matéria", minTotal: 0.3, minProva: 0.3, semZerar: true },
  },
  {
    prefixo: "pmba-soldado-pre-",
    regra: { criterio: "mínimo do último edital (2019): 60 de 100 pontos", pesos: { P1: 0.8, P2: 2 }, minTotal: 0.6 },
  },
  {
    prefixo: "pmpr-soldado-pre-",
    regra: { criterio: "mínimo do último edital (2025): 40% no total e 30% em cada prova", minTotal: 0.4, minProva: 0.3 },
  },
];

export function regraDoSimulado(id: string): Regra | null {
  return REGRAS.find((r) => id.startsWith(r.prefixo))?.regra ?? null;
}

export type QuestaoRegra = { id: string; prova: string | null; disciplina: string };

/** true = aprovado, false = reprovado. `corretas` = ids das questões acertadas na tentativa. */
export function aprovado(regra: Regra, questoes: QuestaoRegra[], corretas: Set<string>): boolean {
  const peso = (p: string | null) => regra.pesos?.[p ?? ""] ?? 1;
  const somar = (lista: QuestaoRegra[]) =>
    lista.reduce((a, q) => ({ max: a.max + peso(q.prova), pts: a.pts + (corretas.has(q.id) ? peso(q.prova) : 0) }), { max: 0, pts: 0 });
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
      for (const d of new Set(daProva.map((q) => q.disciplina)))
        if (!daProva.some((q) => q.disciplina === d && corretas.has(q.id))) return false;
    }
  }
  return true;
}
