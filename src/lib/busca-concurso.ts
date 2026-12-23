/**
 * Busca de concurso tolerante ao jeito que o aluno escreve: "pmba", "pm ba", "pm bahia",
 * "policia militar da bahia" encontram a PM BA; "pmsp" encontra a PMESP. Sem acento, maiúsculas nem "da/do/de".
 */

const ESTADOS: Record<string, string> = {
  AC: "acre", AL: "alagoas", AP: "amapa", AM: "amazonas", BA: "bahia", CE: "ceara", DF: "distrito federal brasilia",
  ES: "espirito santo", GO: "goias", MA: "maranhao", MT: "mato grosso", MS: "mato grosso do sul", MG: "minas gerais",
  PA: "para", PB: "paraiba", PR: "parana", PE: "pernambuco", PI: "piaui", RJ: "rio de janeiro", RN: "rio grande do norte",
  RS: "rio grande do sul", RO: "rondonia", RR: "roraima", SC: "santa catarina", SP: "sao paulo", SE: "sergipe", TO: "tocantins",
};

/** Tipo do órgão, pelo nome por extenso, e os nomes que o aluno usa para ele. */
const TIPOS: [RegExp, string][] = [
  [/bombeiro/, "cbm bm bombeiro corpo militar"],
  [/brigada/, "bm pm brigada policia militar"],
  [/rodoviaria/, "prf policia rodoviaria federal"],
  [/penal/, "pp ppen policia penal penitenciario"],
  [/militar/, "pm policia militar"],
  [/civil/, "pc policia civil"],
  [/federal/, "pf policia federal"],
];

const PARADAS = new Set(["da", "do", "de", "das", "dos", "e"]);

export function normalizar(t: string) {
  return t.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
}

/** Singular simples: "bombeiros" → "bombeiro", "militares" → "militar". */
const singular = (p: string) => (p.length > 4 && p.endsWith("es") && /[rlz]es$/.test(p) ? p.slice(0, -2) : p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p);
const palavras = (t: string) => normalizar(t).split(" ").filter((p) => p && !PARADAS.has(p)).map(singular);

/** Distância de edição até um limite (para erros de digitação: "miltar", "baia"). */
function perto(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let ant = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    ant = cur;
  }
  return ant[b.length] <= max;
}

/** A palavra digitada bate com a do concurso: começo dela, ou com 1 erro (2 em palavras longas). */
function bate(p: string, w: string) {
  if (w.startsWith(p)) return true;
  // Siglas curtas ("pmac" x "pcac") não aceitam erro; nomes sim ("baia" → "bahia").
  if (p.length < 4 || (p.length === 4 && w.length < 5)) return false;
  const max = p.length >= 7 ? 2 : 1;
  return perto(p, w, max) || (w.length > p.length && perto(p, w.slice(0, p.length), max));
}

export type Buscavel = { orgaoCurto: string; orgao: string; cargo: string; banca: string; uf: string; orgaoId?: string };

/** Texto pesquisável de um concurso: nomes, siglas juntas e separadas, estado por extenso. */
export function indice(c: Buscavel) {
  const uf = (c.uf || c.orgaoCurto.match(/\b([A-Z]{2})$/)?.[1] || "").toUpperCase();
  const curto = normalizar(c.orgaoCurto);
  const tipo = TIPOS.find(([r]) => r.test(normalizar(`${c.orgao} ${c.orgaoCurto}`)));
  const prefixo = tipo ? tipo[1].split(" ")[0] : "";
  const ufm = uf.toLowerCase();
  const texto = [c.orgaoCurto, c.orgao, c.cargo, c.banca, uf, ESTADOS[uf] ?? "", c.orgaoId ?? "", tipo?.[1] ?? "", prefixo && ufm ? `${prefixo}${ufm} ${prefixo}e${ufm}` : ""].join(" ");
  const ps = palavras(texto);
  // Formas juntas: "pmba", "bombeirosba", "policiapenalpe", "pmesp".
  const nomesTipo = tipo ? [...tipo[1].split(" "), tipo[1].split(" ").slice(-2).join(""), "bombeiros", "policiamilitar", "policiacivil", "policiapenal", "brigadamilitar"] : [];
  const juntas = ufm ? nomesTipo.filter((n) => tipo![1].replace(/ /g, "").includes(n.replace(/s$/, "")) || (n === "brigadamilitar" && /brigada/.test(tipo![1]))).map((n) => n + ufm) : [];
  return { nome: palavras(c.orgao).join(" "), palavras: ps, junto: new Set([...ps, ...juntas, curto.replace(/ /g, ""), (c.orgaoId ?? "").toLowerCase()]) };
}

/** Cada palavra digitada precisa começar alguma palavra do concurso (ou bater com uma sigla junta). */
export function combina(consulta: string, idx: ReturnType<typeof indice>) {
  const q = palavras(consulta);
  if (q.length === 0) return true;
  const juntoQ = normalizar(consulta).split(" ").filter((p) => p && !PARADAS.has(p)).join("");
  if ([...idx.junto].some((j) => j && j.startsWith(juntoQ))) return true;
  return q.every((p) => idx.palavras.some((w) => bate(p, w)));
}

/** Índices dos concursos que batem. Se a consulta é exatamente uma sigla (ex.: "pmerj"), fica só com ela. */
export function buscar(consulta: string, indices: ReturnType<typeof indice>[]) {
  const junto = normalizar(consulta).split(" ").filter((p) => p && !PARADAS.has(p)).join("");
  const exatos = indices.flatMap((idx, i) => (idx.junto.has(junto) && junto.length >= 3 ? [i] : []));
  if (exatos.length) return exatos;
  // Quem tem o nome igual ao digitado vem primeiro ("policia federal": PF antes das polícias do DF).
  const frase = palavras(consulta).join(" ");
  const nota = (i: number) => (indices[i].nome === frase ? 0 : indices[i].nome.startsWith(frase) ? 1 : 2);
  return indices.flatMap((idx, i) => (combina(consulta, idx) ? [i] : [])).sort((a, b) => nota(a) - nota(b));
}
