/**
 * Confere um arquivo totem-simulado@2 antes de importar e monta o resumo da prévia.
 * Roda no navegador (prévia imediata) e de novo no servidor (antes de gravar).
 */

export type ResumoSimulado = {
  id: string;
  titulo: string;
  concurso: string;
  concursoId: string;
  cargo: string;
  cargoId: string;
  banca: string;
  ano: number | null;
  orgaoId: string | null;
  fase: "pre-edital" | "pos-edital";
  gratis: boolean;
  exemplo: boolean;
  duracaoMin: number | null;
  questoes: number;
  textosBase: number;
  porDisciplina: { nome: string; questoes: number }[];
  gabarito: { letra: string; questoes: number }[];
  dificuldade: { nivel: string; questoes: number }[];
};

export type ConferenciaArquivo = { erros: string[]; avisos: string[]; resumo: ResumoSimulado | null };

const ORDEM_NIVEIS = ["facil", "media", "dificil", "sem dificuldade"];
const NOMES_NIVEIS: Record<string, string> = { facil: "fácil", media: "média", dificil: "difícil" };

type Obj = Record<string, unknown>;
const ehObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function contar(valores: string[]) {
  const m = new Map<string, number>();
  valores.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
  return [...m.entries()];
}

export function lerJson(conteudo: string): { json: unknown; erro?: string } {
  try {
    return { json: JSON.parse(conteudo) };
  } catch (e) {
    return { json: null, erro: `O arquivo não é um JSON válido (${e instanceof Error ? e.message : "erro de leitura"}).` };
  }
}

export function conferirArquivo(json: unknown): ConferenciaArquivo {
  const erros: string[] = [];
  const avisos: string[] = [];
  if (!ehObj(json)) return { erros: ["O arquivo precisa ser um objeto JSON."], avisos, resumo: null };
  if (json.formato !== "totem-simulado@2") erros.push(`"formato" precisa ser "totem-simulado@2" (veio ${JSON.stringify(json.formato ?? null)}).`);

  const s = ehObj(json.simulado) ? json.simulado : null;
  if (!s) return { erros: [...erros, 'Falta o bloco "simulado".'], avisos, resumo: null };

  for (const campo of ["id", "titulo", "concursoId", "cargoId", "bancaId", "cargo", "banca"])
    if (!texto(s[campo])) erros.push(`Falta simulado.${campo}.`);
  if (!texto(s.concurso) && !texto(s.orgao)) erros.push("Falta simulado.concurso (nome do órgão).");
  if (s.id && !/^[a-z0-9-]+$/.test(texto(s.id))) erros.push("simulado.id só pode ter letras minúsculas, números e hífen.");
  const duracao = Number(s.duracaoMin);
  if (!Number.isInteger(duracao) || duracao <= 0) erros.push("simulado.duracaoMin precisa ser um número inteiro de minutos.");
  if (s.fase != null && s.fase !== "pre-edital" && s.fase !== "pos-edital") erros.push('simulado.fase precisa ser "pre-edital" ou "pos-edital".');
  if (s.fase == null) avisos.push('Sem simulado.fase: vai entrar como "pós-edital".');
  if (!texto(s.orgaoId) && s.exemplo !== true) avisos.push("Sem simulado.orgaoId: o concurso não aparece no menu de carreiras (a não ser que já tenha órgão no banco).");
  if (s.exemplo != null && typeof s.exemplo !== "boolean") erros.push("simulado.exemplo precisa ser true ou false.");
  if (s.exemplo === true && s.status !== "gratis") avisos.push('Simulado de exemplo sem status "gratis": ninguém vai conseguir fazer de graça.');
  if (s.ano != null && !Number.isInteger(Number(s.ano))) erros.push("simulado.ano precisa ser um número.");

  const questoes = Array.isArray(json.questoes) ? json.questoes : [];
  if (questoes.length === 0) erros.push('Falta a lista "questoes".');

  const ids = new Set<string>();
  const numeros = new Set<number>();
  const textosBase = new Set(
    (Array.isArray(json.textosBase) ? json.textosBase : []).filter(ehObj).map((t) => texto(t.id)).filter(Boolean),
  );
  const disciplinas: string[] = [];
  const gabaritos: string[] = [];
  const niveis: string[] = [];
  const errosQuestoes: string[] = [];

  questoes.forEach((q, i) => {
    const nome = `Questão ${i + 1}`;
    if (!ehObj(q)) return errosQuestoes.push(`${nome}: não é um objeto.`);
    const id = texto(q.id);
    const numero = Number(q.numero);
    if (!id) errosQuestoes.push(`${nome}: falta id.`);
    else if (ids.has(id)) errosQuestoes.push(`${nome}: id repetido (${id}).`);
    ids.add(id);
    if (!Number.isInteger(numero)) errosQuestoes.push(`${nome}: falta numero.`);
    else if (numeros.has(numero)) errosQuestoes.push(`${nome}: número ${numero} repetido.`);
    numeros.add(numero);
    const d = ehObj(q.disciplina) ? q.disciplina : null;
    if (!d || !texto(d.id) || !texto(d.nome)) errosQuestoes.push(`${nome}: falta disciplina {id, nome}.`);
    else disciplinas.push(texto(d.nome));
    if (!texto(q.enunciado)) errosQuestoes.push(`${nome}: falta enunciado.`);
    const alternativas = Array.isArray(q.alternativas) ? q.alternativas.filter(ehObj) : [];
    const letras = alternativas.map((a) => texto(a.letra));
    if (alternativas.length < 2) errosQuestoes.push(`${nome}: precisa de pelo menos 2 alternativas.`);
    if (alternativas.some((a) => !texto(a.letra) || !texto(a.texto))) errosQuestoes.push(`${nome}: alternativa sem letra ou texto.`);
    const gabarito = texto(q.gabarito);
    if (!letras.includes(gabarito)) errosQuestoes.push(`${nome}: gabarito "${gabarito}" não é uma das alternativas.`);
    else gabaritos.push(gabarito);
    // Certo ou Errado (Cebraspe): só as opções C (Certo) e E (Errado); o erro desconta 1 ponto.
    if (texto(q.formato) === "certo_errado" && (letras.length !== 2 || !letras.includes("C") || !letras.includes("E")))
      errosQuestoes.push(`${nome}: item de Certo ou Errado precisa das alternativas C (Certo) e E (Errado).`);
    if (q.textoBase && !textosBase.has(texto(q.textoBase))) errosQuestoes.push(`${nome}: texto-base "${texto(q.textoBase)}" não existe em textosBase.`);
    if (!texto(q.comentario)) avisos.push(`${nome}: sem comentário.`);
    if (!ehObj(q.assunto) || !texto(q.assunto.id)) avisos.push(`${nome}: sem assunto do edital (estatísticas por assunto ficam incompletas).`);
    niveis.push(texto(q.dificuldade) || "sem dificuldade");
  });
  // Mostra só as primeiras falhas por questão para a lista não ficar enorme.
  erros.push(...errosQuestoes.slice(0, 15));
  if (errosQuestoes.length > 15) erros.push(`… e mais ${errosQuestoes.length - 15} problemas nas questões.`);
  const avisosQuestoes = avisos.filter((a) => a.startsWith("Questão"));
  const avisosGerais = avisos.filter((a) => !a.startsWith("Questão"));
  const avisosFinais = [...avisosGerais, ...avisosQuestoes.slice(0, 8)];
  if (avisosQuestoes.length > 8) avisosFinais.push(`… e mais ${avisosQuestoes.length - 8} avisos nas questões.`);

  const resumo: ResumoSimulado = {
    id: texto(s.id),
    titulo: texto(s.titulo),
    concurso: texto(s.concurso) || texto(s.orgao),
    concursoId: texto(s.concursoId),
    cargo: texto(s.cargo),
    cargoId: texto(s.cargoId),
    banca: texto(s.banca),
    ano: s.ano != null && Number.isInteger(Number(s.ano)) ? Number(s.ano) : null,
    orgaoId: texto(s.orgaoId) || null,
    fase: s.fase === "pre-edital" ? "pre-edital" : "pos-edital",
    gratis: s.status === "gratis",
    exemplo: s.exemplo === true,
    duracaoMin: Number.isInteger(duracao) ? duracao : null,
    questoes: questoes.length,
    textosBase: textosBase.size,
    porDisciplina: contar(disciplinas).map(([nome, n]) => ({ nome, questoes: n })),
    gabarito: contar(gabaritos)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([letra, n]) => ({ letra, questoes: n })),
    dificuldade: contar(niveis)
      .sort(([a], [b]) => ORDEM_NIVEIS.indexOf(a) - ORDEM_NIVEIS.indexOf(b))
      .map(([nivel, n]) => ({ nivel: NOMES_NIVEIS[nivel] ?? nivel, questoes: n })),
  };
  return { erros, avisos: avisosFinais, resumo };
}
