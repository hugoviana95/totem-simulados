/**
 * Dados de exemplo da interface.
 * Tudo aqui será trocado por consultas ao Supabase (simulados, questões,
 * créditos, tentativas e ranking). A correção oficial vai rodar no servidor.
 */

export type Materia = {
  nome: string;
  questoes: number;
};

export type Simulado = {
  id: string;
  concurso: string;
  concursoCurto: string;
  banca: string;
  titulo: string;
  dataProva: string; // dd/mm/aaaa
  duracaoMin: number;
  materias: Materia[];
  status: "gratis" | "pago" | "em-breve";
  lancamento?: string;
};

export const PRECO_AVULSO = 9.99;

export type Pacote = {
  id: string;
  nome: string;
  creditos: number;
  preco: number | null; // null = ainda não definido
  destaque?: boolean;
};

export const PACOTES: Pacote[] = [
  { id: "avulso", nome: "Avulso", creditos: 1, preco: PRECO_AVULSO },
  { id: "pacote-5", nome: "Pacote 5 créditos", creditos: 5, preco: null, destaque: true },
  { id: "pacote-10", nome: "Pacote 10 créditos", creditos: 10, preco: null },
];

const MATERIAS_GM_CAMPINAS: Materia[] = [
  { nome: "Língua Portuguesa", questoes: 20 },
  { nome: "Matemática", questoes: 10 },
  { nome: "Conhecimentos Gerais", questoes: 10 },
  { nome: "Legislação", questoes: 20 },
];

export const SIMULADOS: Simulado[] = [
  {
    id: "gm-campinas-1",
    concurso: "Guarda Municipal de Campinas",
    concursoCurto: "GM Campinas",
    banca: "Vunesp",
    titulo: "Simulado 1",
    dataProva: "21/03/2027",
    duracaoMin: 180,
    materias: MATERIAS_GM_CAMPINAS,
    status: "gratis",
  },
  {
    id: "gm-campinas-2",
    concurso: "Guarda Municipal de Campinas",
    concursoCurto: "GM Campinas",
    banca: "Vunesp",
    titulo: "Simulado 2",
    dataProva: "21/03/2027",
    duracaoMin: 180,
    materias: MATERIAS_GM_CAMPINAS,
    status: "pago",
    lancamento: "[DATA]",
  },
  {
    id: "pm-sp-1",
    concurso: "Polícia Militar de SP",
    concursoCurto: "PM SP",
    banca: "Vunesp",
    titulo: "Simulado 1",
    dataProva: "28/02/2027",
    duracaoMin: 240,
    materias: [],
    status: "em-breve",
  },
];

export function getSimulado(id: string) {
  return SIMULADOS.find((s) => s.id === id);
}

export type Questao = {
  numero: number;
  materia: string;
  enunciado: string;
  alternativas: { letra: Letra; texto: string }[];
  gabarito: Letra; // no produto real fica só no servidor
  comentario: string;
};

export const LETRAS = ["A", "B", "C", "D", "E"] as const;
export type Letra = (typeof LETRAS)[number];

/** Gera questões de exemplo na distribuição de matérias do simulado. */
export function getQuestoes(simulado: Simulado): Questao[] {
  const questoes: Questao[] = [];
  let n = 1;
  for (const m of simulado.materias) {
    for (let i = 0; i < m.questoes; i++) {
      questoes.push({
        numero: n,
        materia: m.nome,
        enunciado: `[Enunciado de exemplo da questão ${n} — ${m.nome}. Aqui entra a questão gerada no estilo da ${simulado.banca}, com o mesmo tamanho e tom da prova real.]`,
        alternativas: LETRAS.map((letra) => ({ letra, texto: `Alternativa ${letra}` })),
        gabarito: LETRAS[(n * 7) % 5],
        comentario: "[Comentário do gabarito: por que a alternativa certa está certa e as outras não.]",
      });
      n++;
    }
  }
  return questoes;
}

export function totalQuestoes(simulado: Simulado) {
  return simulado.materias.reduce((acc, m) => acc + m.questoes, 0);
}

/** Aluno de exemplo para a área do aluno. */
export const ALUNO_EXEMPLO = {
  nome: "[Nome]",
  creditos: 2,
  concursoAlvo: "gm-campinas-1",
  ultimaNota: 68,
  variacao: 9,
  posicao: 42,
  candidatos: 310,
  feitos: { total: 3, gratis: 1, comprados: 2 },
  evolucao: [
    { rotulo: "Sim. 1", nota: 52 },
    { rotulo: "Sim. 2", nota: 59 },
    { rotulo: "Sim. 3", nota: 68 },
  ],
  porMateria: [
    { nome: "Língua Portuguesa", pct: 74 },
    { nome: "Matemática", pct: 55 },
    { nome: "Legislação", pct: 70 },
    { nome: "Conhecimentos Gerais", pct: 61 },
  ],
};

export function formatarPreco(valor: number | null) {
  if (valor == null) return "[PREÇO]";
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
