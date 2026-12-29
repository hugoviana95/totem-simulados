import pcpe2026Agente1 from "@/data/simulados/pcpe-2026-agente-1.json";

/**
 * Dados de exemplo da interface.
 * Tudo aqui será trocado por consultas ao Supabase (simulados, questões,
 * compras, tentativas e ranking). A correção oficial vai rodar no servidor.
 */

export type Materia = {
  nome: string;
  questoes: number;
  /** Recortes da matéria neste simulado (ex.: História de Pernambuco). */
  subtopicos?: string[];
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
  /** Preço do acesso ao simulado, em reais (o aluno compra cada simulado). */
  preco?: number;
  lancamento?: string;
  /** Quantos alunos já entregaram este simulado (vem do banco). */
  participantes: number;
  /** Notas de corte de provas anteriores do mesmo cargo, para comparar enquanto não há ranking. */
  cortes?: CorteHistorico[];
  /** Feito antes do edital sair (com base no edital anterior) ou depois, sobre o edital publicado. */
  fase?: FaseEdital;
  /** Simulado de exemplo grátis (genérico): fora do catálogo de concursos, em destaque para quem chega. */
  exemplo?: boolean;
  /** Média das estrelas dos alunos; só vem com 5 avaliações ou mais. */
  avaliacao?: { media: number; total: number };
};

export type FaseEdital = "pre-edital" | "pos-edital";

/** O ranking só aparece quando o simulado tem pelo menos este número de participantes. */
export const RANKING_MINIMO = 30;
/** Ranking escondido por enquanto (Hugo, 20/12: poucos usuários). Mude para true para mostrar de novo. */
export const RANKING_VISIVEL = false;

export type CorteHistorico = {
  ano: number;
  cargo: string;
  /** Pontuação da objetiva do último candidato da ampla concorrência que seguiu para a fase seguinte. */
  nota: number;
  maximo: number;
  /** Quanto cada erro descontava naquela prova (0 = sem desconto). */
  descontoPorErro: number;
  criterio: string;
  fonte: { nome: string; url: string };
};

/** Pontuação pela regra de uma prova anterior (acertos menos o desconto por erro). */
export function pontuarComRegra(acertos: number, erros: number, corte: CorteHistorico) {
  return Math.max(0, acertos - erros * corte.descontoPorErro);
}

/**
 * PC PE, Agente de Polícia (Cebraspe). Mesmo formato do simulado: 60 questões A–E (P1 20 + P2 40).
 * Corte = menor nota da ampla concorrência entre os que tiveram a redação corrigida.
 */
const CORTES_PCPE_AGENTE: CorteHistorico[] = [
  {
    ano: 2023,
    cargo: "Agente de Polícia",
    nota: 42,
    maximo: 60,
    descontoPorErro: 0,
    criterio: "Menor nota da ampla concorrência entre os 1.425 candidatos que tiveram a redação corrigida.",
    fonte: {
      nome: "Edital nº 5 (PC PE 2023), resultado final nas objetivas",
      url: "https://cdn.cebraspe.org.br/concursos/pc_pe_23/arquivos/ED_5_2023_PC_PE_RES_FINAL_OBJ_PROV_DISC.PDF",
    },
  },
  {
    ano: 2016,
    cargo: "Agente de Polícia",
    nota: 39.25,
    maximo: 60,
    descontoPorErro: 0.25,
    criterio:
      "Menor nota da ampla concorrência entre os 1.940 candidatos que tiveram a redação corrigida. Em 2016 cada erro descontava 0,25.",
    fonte: {
      nome: "Edital nº 7 (SDS PE 2016), resultado final nas objetivas",
      url: "https://cdn.cebraspe.org.br/concursos/SDS_PE_16_Civil/arquivos/ED_7_2016_SDS_PE_16_CIVIL_FINAL_OBJ_PROV_DISC_AGENTE_E_ESCRIVAO.PDF",
    },
  },
];

const MATERIAS_GM_CAMPINAS: Materia[] = [
  { nome: "Língua Portuguesa", questoes: 20 },
  { nome: "Matemática", questoes: 10 },
  { nome: "Conhecimentos Gerais", questoes: 10 },
  { nome: "Legislação", questoes: 20 },
];

export const SIMULADOS: Simulado[] = [
  {
    id: "pcpe-2026-agente-1",
    concurso: "Polícia Civil de Pernambuco · Agente",
    concursoCurto: "PC PE Agente",
    banca: "Cebraspe",
    titulo: "Simulado 1",
    dataProva: "[DATA]",
    duracaoMin: 240,
    materias: pcpe2026Agente1.simulado.materias,
    status: "gratis",
    fase: "pos-edital",
    participantes: 7, // exemplo
    cortes: CORTES_PCPE_AGENTE,
  },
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
    fase: "pos-edital",
    participantes: 310, // exemplo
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
    fase: "pre-edital",
    preco: 9.99,
    lancamento: "[DATA]",
    participantes: 0,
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
    participantes: 0,
  },
];

export function getSimulado(id: string) {
  return SIMULADOS.find((s) => s.id === id);
}

/** Texto ou situação hipotética compartilhado por várias questões (ex.: "Texto 1A1-I"). */
export type TextoBase = {
  id: string;
  titulo: string;
  conteudo: string; // parágrafos separados por linha em branco
  fonte: string;
};

export type Questao = {
  numero: number;
  materia: string;
  enunciado: string;
  alternativas: { letra: Letra; texto: string }[];
  gabarito: Letra; // no produto real fica só no servidor
  comentario: string;
  /** Campos dos simulados reais (formato totem-simulado@2), usados nas estatísticas. */
  id?: string; // id estável da questão no banco
  prova?: string; // P1, P2...
  disciplinaId?: string; // ex.: direito-penal
  assunto?: { id: string; itemEdital: string; nome: string; subtopico?: string }; // item do edital; subtópico = recorte da matéria (ex.: História de Pernambuco)
  topico?: string; // recorte mais fino dentro do assunto
  dificuldade?: "facil" | "media" | "dificil";
  habilidade?: "conhecimento" | "compreensao" | "aplicacao" | "analise";
  formato?: "assertiva_unica" | "julgamento_itens" | "certo_errado"; // certo_errado: alternativas C e E, erro desconta 1
  contexto?: "texto_base" | "situacao_hipotetica" | "sem_contexto";
  referencias?: string[]; // fundamentos legais e jurisprudência
  textoBase?: TextoBase;
  justificativas?: Record<Letra, string>; // por que cada alternativa está certa ou errada
  origem?: { concurso: string; cargo: string; banca: string; autoria: string; versao: number };
};

/**
 * Formato de importação de um simulado (totem-simulado@2): um JSON com
 * `simulado`, `dicionario` (valores aceitos), `textosBase` e `questoes`.
 * É o mesmo formato que vai para o banco.
 */
type QuestaoArquivo = {
  id: string;
  numero: number;
  prova: string;
  disciplina: { id: string; nome: string };
  assunto: { id: string; itemEdital: string; nome: string };
  topico: string;
  dificuldade: string;
  habilidade: string;
  formato: string;
  contexto: string;
  referencias: string[];
  textoBase: string | null;
  enunciado: string;
  alternativas: { letra: string; texto: string }[];
  gabarito: string;
  comentario: string;
  justificativas: Record<string, string>;
  origem: { concurso: string; cargo: string; banca: string; autoria: string; versao: number };
};

type ArquivoSimulado = {
  formato: string;
  textosBase: TextoBase[];
  questoes: QuestaoArquivo[];
};

function carregarArquivo(arquivo: ArquivoSimulado): Questao[] {
  const textos = new Map(arquivo.textosBase.map((t) => [t.id, t]));
  return arquivo.questoes.map(({ disciplina, textoBase, ...q }) => ({
    ...q,
    materia: disciplina.nome,
    disciplinaId: disciplina.id,
    alternativas: q.alternativas as Questao["alternativas"],
    gabarito: q.gabarito as Letra,
    justificativas: q.justificativas as Record<Letra, string>,
    dificuldade: q.dificuldade as Questao["dificuldade"],
    habilidade: q.habilidade as Questao["habilidade"],
    formato: q.formato as Questao["formato"],
    contexto: q.contexto as Questao["contexto"],
    textoBase: textoBase ? textos.get(textoBase) : undefined,
  }));
}

/** Simulados que já têm questões prontas (os demais usam questões de exemplo). */
const QUESTOES_PRONTAS: Record<string, Questao[]> = {
  "pcpe-2026-agente-1": carregarArquivo(pcpe2026Agente1 as ArquivoSimulado),
};

export const LETRAS = ["A", "B", "C", "D", "E"] as const;
export type Letra = (typeof LETRAS)[number];

/** Gera questões de exemplo na distribuição de matérias do simulado. */
export function getQuestoes(simulado: Simulado): Questao[] {
  const prontas = QUESTOES_PRONTAS[simulado.id];
  if (prontas) return prontas;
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
  ultimoSimulado: "pcpe-2026-agente-1",
  ultimaNota: 68, // % de acertos no último simulado
  variacao: 9,
  posicao: 42, // posição no ranking da tela de resultado
  feitos: { total: 3, gratis: 1, comprados: 2 },
  evolucao: [
    { rotulo: "Sim. 1", nota: 52 },
    { rotulo: "Sim. 2", nota: 59 },
    { rotulo: "Sim. 3", nota: 68 },
  ],
  porMateria: [
    { nome: "Direito Penal", pct: 74 },
    { nome: "Língua Portuguesa", pct: 55 },
    { nome: "Direito Processual Penal", pct: 70 },
    { nome: "Informática", pct: 61 },
    { nome: "Direito Constitucional", pct: 67 },
    { nome: "Direito Administrativo", pct: 58 },
    { nome: "Legislação Estadual", pct: 50 },
    { nome: "Raciocínio Lógico", pct: 43 },
    { nome: "Contabilidade Geral", pct: 38 },
    { nome: "Estatística", pct: 57 },
  ],
};

export function formatarPreco(valor: number | null) {
  if (valor == null) return "[PREÇO]";
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/**
 * Editais que o site atende. A página inicial pede para o aluno escolher o dele,
 * e tudo depois (simulados, cadastro, comparação com o corte) parte dessa escolha.
 */
export type Edital = {
  id: string;
  orgao: string;
  orgaoCurto: string;
  cargo: string;
  banca: string;
  /** Id da banca (tabela bancas), para a página /bancas/<id>. Vazio quando o concurso ainda não tem banca. */
  bancaId?: string;
  uf: string;
  situacao: "aberto" | "previsto" | "encerrado";
  dataProva: string;
  formato: string;
  simulados: string[]; // ids de SIMULADOS
  inscricoesAte?: string; // dd/mm/aaaa
  /** Órgão do edital (ex.: "pcpe"), para o menu de carreiras. */
  orgaoId?: string;
  /** Status do certame (concursos.status): só estes 3 valores. */
  status?: StatusCertame;
  /** Etiqueta própria no lugar do status (concursos.etiqueta, ex.: "Base: edital 2025" na PF, sem concurso novo). */
  etiqueta?: string;
  /** Frase na página do concurso (concursos.aviso, ex.: "Novo concurso ainda não autorizado"). */
  aviso?: string;
  vagas?: number;
  inscricoesEncerradas?: boolean;
};

/** "inscrições até dd/mm" ou "inscrições encerradas" quando a data passou. */
export function textoInscricoes(e: Pick<Edital, "inscricoesAte" | "inscricoesEncerradas" | "situacao">) {
  if (e.inscricoesEncerradas || (!e.inscricoesAte && e.situacao === "encerrado")) return "inscrições encerradas";
  return e.inscricoesAte ? `inscrições até ${e.inscricoesAte.slice(0, 5)}` : null;
}

export type StatusCertame = "autorizado" | "banca_contratada" | "edital_publicado";
export const STATUS_CERTAME: Record<StatusCertame, string> = {
  autorizado: "Concurso autorizado",
  banca_contratada: "Banca contratada",
  edital_publicado: "Edital publicado",
};
/** Rótulo do status do certame; sem status, cai no texto antigo da situação. */
export function rotuloStatus(e: Pick<Edital, "status" | "situacao" | "etiqueta">) {
  if (e.etiqueta) return e.etiqueta;
  return e.status ? STATUS_CERTAME[e.status] : e.situacao === "previsto" ? "Pré-edital" : "Edital publicado";
}
/** Aviso para certame sem simulado ainda. */
export const EM_DESENVOLVIMENTO = "Simulados em desenvolvimento";

/** Carreira (PM, Bombeiros, PC...) com todos os órgãos dela, tenham edital ou não. */
export type Carreira = {
  id: string;
  nome: string;
  orgaos: { id: string; sigla: string; nome: string; uf: string }[];
};
