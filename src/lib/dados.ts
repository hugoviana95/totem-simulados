import pcpe2026Agente1 from "@/data/simulados/pcpe-2026-agente-1.json";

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
  /** Quantos alunos já entregaram este simulado (vem do banco). */
  participantes: number;
  /** Notas de corte de provas anteriores do mesmo cargo, para comparar enquanto não há ranking. */
  cortes?: CorteHistorico[];
};

/** O ranking só aparece quando o simulado tem pelo menos este número de participantes. */
export const RANKING_MINIMO = 30;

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
    id: "pcpe-2026-agente-1",
    concurso: "Polícia Civil de Pernambuco · Agente",
    concursoCurto: "PC PE Agente",
    banca: "Cebraspe",
    titulo: "Simulado 1",
    dataProva: "[DATA]",
    duracaoMin: 240,
    materias: pcpe2026Agente1.simulado.materias,
    status: "gratis",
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
  assunto?: { id: string; itemEdital: string; nome: string }; // item do conteúdo programático do edital
  topico?: string; // recorte mais fino dentro do assunto
  dificuldade?: "facil" | "media" | "dificil";
  habilidade?: "conhecimento" | "compreensao" | "aplicacao" | "analise";
  formato?: "assertiva_unica" | "julgamento_itens";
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
  creditos: 2,
  concursoAlvo: "pcpe-2026-agente-1",
  ultimaNota: 68, // % de acertos no último simulado
  ultimosAcertos: 41,
  ultimosErros: 17,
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
    { nome: "Direito Penal", pct: 74 },
    { nome: "Língua Portuguesa", pct: 55 },
    { nome: "Direito Processual Penal", pct: 70 },
    { nome: "Informática", pct: 61 },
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
  uf: string;
  situacao: "aberto" | "previsto";
  carreira: Carreira;
  dataProva: string;
  formato: string;
  simulados: string[]; // ids de SIMULADOS
};

export const CARREIRAS = ["Polícia Civil", "Polícia Militar", "Guarda Municipal"] as const;
export type Carreira = (typeof CARREIRAS)[number];

export const EDITAIS: Edital[] = [
  {
    id: "pcpe-2026-agente",
    orgao: "Polícia Civil de Pernambuco",
    orgaoCurto: "PC PE",
    cargo: "Agente de Polícia",
    banca: "Cebraspe",
    uf: "PE",
    situacao: "aberto",
    carreira: "Polícia Civil",
    dataProva: "[DATA]",
    formato: "60 questões de A a E · sem desconto por erro",
    simulados: ["pcpe-2026-agente-1"],
  },
  {
    id: "gm-campinas-2027",
    orgao: "Guarda Municipal de Campinas",
    orgaoCurto: "GM Campinas",
    cargo: "Guarda Municipal",
    banca: "Vunesp",
    uf: "SP",
    situacao: "aberto",
    carreira: "Guarda Municipal",
    dataProva: "21/03/2027",
    formato: "60 questões de A a E",
    simulados: ["gm-campinas-1", "gm-campinas-2"],
  },
  {
    id: "pm-sp-2027",
    orgao: "Polícia Militar de SP",
    orgaoCurto: "PM SP",
    cargo: "Soldado",
    banca: "Vunesp",
    uf: "SP",
    situacao: "previsto",
    carreira: "Polícia Militar",
    dataProva: "28/02/2027",
    formato: "[FORMATO]",
    simulados: [],
  },
];

export function getEdital(id: string) {
  return EDITAIS.find((e) => e.id === id);
}

/** Edital a que um simulado pertence. */
export function editalDoSimulado(simuladoId: string) {
  return EDITAIS.find((e) => e.simulados.includes(simuladoId));
}

export function simuladosDoEdital(edital: Edital) {
  return edital.simulados.map((id) => getSimulado(id)).filter((s): s is Simulado => Boolean(s));
}

/** Matérias cobradas no edital (vêm do primeiro simulado que tem matérias). */
export function materiasDoEdital(edital: Edital): Materia[] {
  return simuladosDoEdital(edital).find((s) => s.materias.length > 0)?.materias ?? [];
}

/** Tira acentos e caixa, para busca. */
export function normalizar(t: string) {
  return t.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
}

/**
 * Busca de editais por órgão, cargo, banca, estado, carreira ou matéria
 * (como a busca do topo dos sites de questões).
 */
export function buscarEditais(termo: string, lista: Edital[] = EDITAIS) {
  const t = normalizar(termo);
  if (!t) return lista;
  return lista.filter((e) =>
    normalizar(
      [e.orgao, e.orgaoCurto, e.cargo, e.banca, e.uf, e.carreira, ...materiasDoEdital(e).map((m) => m.nome)].join(" "),
    ).includes(t),
  );
}
