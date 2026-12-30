import { aprovado, type Regra } from "@/lib/aprovacao";
import "server-only";
import { exigirUsuario } from "@/lib/auth";
import { cliente, simuladosDoBanco } from "@/lib/banco";
import { catalogo } from "@/lib/catalogo";
import { ALUNO_EXEMPLO, formatarPreco, getSimulado, type Edital, type Simulado } from "@/lib/dados";

/** Dados do painel do aluno (resumo, meus simulados e desempenho), usados pelas três páginas do painel. */
export type ItemMeu = {
  chave: string;
  nome: string;
  meta: string;
  acao: string;
  href: string;
  primario: boolean;
  /** Segundo botão (ex.: refazer um simulado já entregue). */
  extra?: { acao: string; href: string };
  /** Download do caderno em PDF (só para quem tem acesso). */
  pdf?: string;
  /** Etiqueta aprovado/reprovado da última tentativa, com o critério usado. */
  situacao?: { aprovado: boolean; criterio: string };
};

export type DadosPainel = {
  nome: string;
  exemplo: boolean;
  ultima: { nota: number; variacao: number | null; rotulo: string } | null;
  feitos: { total: number; gratis: number; comprados: number };
  evolucao: { rotulo: string; nota: number }[];
  porMateria: { nome: string; pct: number; tempoMedioSeg: number | null; subtopicos?: { nome: string; pct: number; questoes: number }[] }[];
  meus: ItemMeu[];
  /** Simulado de exemplo grátis, só enquanto o aluno ainda não o começou. */
  simuladoExemplo: Simulado | null;
  /** Ids dos simulados que a conta ainda pode fazer de graça (1º de cada cargo, só se o grátis não foi usado). */
  primeiroGratis: string[];
  /** Simulados à venda que o aluno ainda não tem (os primeiros; o resto em /simulados). */
  disponiveis: Simulado[];
  /** Concurso (cargo) do aluno: o salvo na conta ou, sem ele, o do último simulado comprado/feito. */
  cargoAlvo: string | null;
  /** true quando o aluno escolheu (salvo na conta); false quando veio do último simulado. */
  cargoSalvo: boolean;
  /** Editais do catálogo (para o seletor e para filtrar por concurso). */
  editais: Edital[];
  todos: Simulado[];
  /** Simulados entregues, do mais antigo ao mais novo (nota e data). */
  entregas: { simuladoId: string; nota: number; data: string; pontos?: number; max?: number }[];
}

export function dadosDeExemplo(): DadosPainel {
  const aluno = ALUNO_EXEMPLO;
  const ultimo = getSimulado(aluno.ultimoSimulado)!;
  return {
    nome: aluno.nome,
    exemplo: true,
    ultima: { nota: aluno.ultimaNota, variacao: aluno.variacao, rotulo: `${ultimo.concursoCurto} · ${ultimo.titulo}` },
    feitos: aluno.feitos,
    evolucao: aluno.evolucao,
    porMateria: aluno.porMateria.map((m, i) => ({ ...m, tempoMedioSeg: [95, 140, 110, 72, 88, 101, 79, 165, 150, 132][i] ?? null })),
    meus: [
      { chave: "1", nome: `${ultimo.titulo} · ${ultimo.concursoCurto}`, meta: `${aluno.ultimaNota}% de acertos`, acao: "Ver resultado", href: `/simulados/${ultimo.id}/resultado`, primario: false },
    ],
    simuladoExemplo: null,
    primeiroGratis: [],
    disponiveis: [],
    cargoAlvo: null,
    cargoSalvo: false,
    editais: [],
    todos: [],
    entregas: [],
  };
}

export async function dadosDoBanco(): Promise<DadosPainel | null> {
  const db = await cliente();
  if (!db) return null;
  const usuario = await exigirUsuario("/painel");

  const [{ data: tentativas }, { data: acessos }, { data: materias }, simulados, { editais }, { data: perfil }, { data: subs }] = await Promise.all([
    db
      .from("tentativas")
      .select("id, simulado_id, entregue_em, nota, acertos, erros, em_branco, pontos")
      .eq("usuario_id", usuario.id)
      .order("iniciada_em"),
    db.from("acessos").select("simulado_id, origem").eq("usuario_id", usuario.id),
    db
      .from("desempenho_disciplinas")
      .select("disciplina, questoes, acertos, pct_acertos, tempo_medio_seg")
      .eq("usuario_id", usuario.id)
      .order("pct_acertos", { ascending: false }),
    simuladosDoBanco(db),
    catalogo(),
    db.from("perfis").select("cargo_alvo").eq("id", usuario.id).maybeSingle(),
    db
      .from("desempenho_subtopicos")
      .select("disciplina, subtopico, ordem, questoes, pct_acertos")
      .eq("usuario_id", usuario.id)
      .order("ordem"),
  ]);
  // Subtópicos de cada matéria (ex.: História > História de Pernambuco), na ordem da lista oficial.
  const subsPorMateria = new Map<string, { nome: string; pct: number; questoes: number }[]>();
  for (const s of (subs ?? []) as { disciplina: string; subtopico: string; questoes: number; pct_acertos: number }[]) {
    const lista = subsPorMateria.get(s.disciplina) ?? [];
    lista.push({ nome: s.subtopico, pct: Math.round(Number(s.pct_acertos)), questoes: s.questoes });
    subsPorMateria.set(s.disciplina, lista);
  }
  // Um simulado grátis por conta: o 1º simulado do cargo escolhido (resgatado ao abrir o simulado).
  const { data: gratisLivre } = await db.rpc("gratis_disponivel");
  const primeiros = new Set(gratisLivre ? editais.map((e) => e.simulados[0]).filter(Boolean) : []);

  const porId = new Map(simulados.map((s) => [s.id, s]));
  const rotulo = (id: string) => {
    const s = porId.get(id);
    return s ? `${s.concursoCurto} · ${s.titulo}` : id;
  };
  const entregues = (tentativas ?? []).filter((t) => t.entregue_em) as { id: string; simulado_id: string; nota: number; entregue_em: string; acertos: number | null; erros: number | null; em_branco: number | null; pontos: number | null }[];

  // Etiqueta aprovado/reprovado: última tentativa entregue de cada simulado que tem regra.
  const ultimaPorSimulado = new Map(entregues.map((t) => [t.simulado_id, t]));
  const regras = new Map<string, Regra>();
  if (ultimaPorSimulado.size) {
    const { data: rg } = await db.from("simulados").select("id, cargos ( regra_aprovacao )").in("id", [...ultimaPorSimulado.keys()]);
    for (const r of rg ?? []) {
      const regra = (r.cargos as unknown as { regra_aprovacao: Regra | null } | null)?.regra_aprovacao;
      if (regra) regras.set(r.id as string, regra);
    }
  }
  const regraDoSimulado = (id: string) => regras.get(id) ?? null;
  const comRegra = [...ultimaPorSimulado.values()].filter((t) => regraDoSimulado(t.simulado_id));
  const situacao = new Map<string, boolean>();
  if (comRegra.length) {
    const [{ data: qs }, { data: rs }] = await Promise.all([
      db.from("simulado_questoes").select("questao_id, simulado_id, prova, questoes ( disciplina_id, formato )").in("simulado_id", comRegra.map((t) => t.simulado_id)),
      db.from("respostas").select("tentativa_id, questao_id, correta").in("tentativa_id", comRegra.map((t) => t.id)).not("letra", "is", null),
    ]);
    for (const t of comRegra) {
      const questoes = (qs ?? [])
        .filter((q) => q.simulado_id === t.simulado_id)
        .map((q) => ({
          id: q.questao_id as string,
          prova: q.prova as string | null,
          disciplina: (q.questoes as unknown as { disciplina_id: string } | null)?.disciplina_id ?? "",
          penaliza: (q.questoes as unknown as { formato: string } | null)?.formato === "certo_errado",
        }));
      const daTentativa = (rs ?? []).filter((r) => r.tentativa_id === t.id);
      const corretas = new Set(daTentativa.filter((r) => r.correta).map((r) => r.questao_id as string));
      const erradas = new Set(daTentativa.filter((r) => !r.correta).map((r) => r.questao_id as string));
      if (questoes.length) situacao.set(t.simulado_id, aprovado(regraDoSimulado(t.simulado_id)!, questoes, corretas, erradas));
    }
  }
  const ultima = entregues.at(-1);
  const penultima = entregues.at(-2);
  const origem = new Map((acessos ?? []).map((a) => [a.simulado_id as string, a.origem as string]));
  const feitosIds = new Set(entregues.map((t) => t.simulado_id));

  // "Meus simulados" = os que o aluno já liberou, começou ou fez. O resto o aluno acha em /simulados.
  // Inclui o grátis (todos têm acesso) e, para o admin, todos os simulados (ele acessa qualquer um).
  const comecados = new Set([...origem.keys(), ...(tentativas ?? []).map((t) => t.simulado_id as string)]);
  // O simulado de exemplo genérico saiu do produto: nunca aparece, nem para quem já o fez.
  const temAcessoA = (s: Simulado) =>
    !s.exemplo && (comecados.has(s.id) || s.status === "gratis" || usuario.papel === "admin");
  const meus: ItemMeu[] = simulados.filter(temAcessoA).map((s) => {
    const nome = `${s.titulo} · ${s.concursoCurto}`;
    const ultimaDoSimulado = [...entregues].reverse().find((t) => t.simulado_id === s.id);
    if (ultimaDoSimulado)
      return {
        chave: s.id,
        nome,
        meta: `nota ${Math.round(Number(ultimaDoSimulado.nota))}%`,
        situacao: situacao.has(s.id) ? { aprovado: situacao.get(s.id)!, criterio: regraDoSimulado(s.id)!.criterio } : undefined,
        acao: "Ver resultado",
        href: `/simulados/${s.id}/resultado`,
        primario: false,
        extra: { acao: "Refazer", href: `/simulados/${s.id}` },
        pdf: `/simulados/${s.id}/pdf`,
      };
    if (origem.has(s.id) || s.status === "gratis" || usuario.papel === "admin")
      return { chave: s.id, nome, meta: s.status === "gratis" ? "grátis" : "liberado", acao: "Começar", href: `/simulados/${s.id}`, primario: true, pdf: `/simulados/${s.id}/pdf` };
    if (primeiros.has(s.id)) return { chave: s.id, nome, meta: "grátis", acao: "Começar", href: `/simulados/${s.id}`, primario: true };
    return { chave: s.id, nome, meta: formatarPreco(s.preco ?? null), acao: "Comprar", href: `/comprar?simulado=${s.id}`, primario: false };
  });

  // Concurso do aluno: o salvo; sem ele, o do último simulado comprado ou feito (o de exemplo não conta).
  const salvo = (perfil?.cargo_alvo as string | null) ?? null;
  const cargoDe = (id: string) => editais.find((e) => e.simulados.includes(id))?.id ?? null;
  const recentes = [...(tentativas ?? []).map((t) => t.simulado_id as string).reverse(), ...[...origem.keys()]];
  const cargoAlvo =
    (salvo && editais.some((e) => e.id === salvo) ? salvo : null) ??
    recentes.map(cargoDe).find((c) => c != null) ??
    null;

  return {
    nome: usuario.nome || usuario.email,
    exemplo: false,
    ultima: ultima
      ? {
          nota: Math.round(Number(ultima.nota)),
          variacao: penultima ? Math.round(Number(ultima.nota) - Number(penultima.nota)) : null,
          rotulo: rotulo(ultima.simulado_id),
        }
      : null,
    feitos: {
      total: feitosIds.size,
      gratis: [...feitosIds].filter((id) => origem.get(id) === "gratis").length,
      comprados: [...feitosIds].filter((id) => origem.get(id) === "compra").length,
    },
    evolucao: entregues.slice(-8).map((t, i) => ({ rotulo: `${i + 1}º`, nota: Math.round(Number(t.nota)) })),
    porMateria: ((materias ?? []) as { disciplina: string; pct_acertos: number; tempo_medio_seg: number | null }[]).map((m) => ({
      nome: m.disciplina,
      pct: Math.round(Number(m.pct_acertos)),
      tempoMedioSeg: m.tempo_medio_seg == null ? null : Number(m.tempo_medio_seg),
      subtopicos: subsPorMateria.get(m.disciplina) ?? [],
    })),
    meus,
    simuladoExemplo: null,
    primeiroGratis: [...primeiros],
    disponiveis: simulados.filter((s) => !s.exemplo && !comecados.has(s.id) && s.status !== "em-breve"),
    cargoAlvo,
    cargoSalvo: Boolean(salvo),
    editais,
    todos: simulados,
    entregas: entregues.map((t) => {
      const max = Number(t.acertos ?? 0) + Number(t.erros ?? 0) + Number(t.em_branco ?? 0);
      return { simuladoId: t.simulado_id, nota: Math.round(Number(t.nota)), data: t.entregue_em, pontos: Number(t.pontos ?? t.acertos ?? 0), max: max || undefined };
    }),
  };
}

export function tempoCurto(seg: number) {
  const s = Math.round(seg);
  return s >= 60 ? `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, "0")}s` : `${s}s`;
}


/**
 * Questões respondidas pelo aluno no concurso escolhido (Hugo, 28/12): soma todas as tentativas entregues
 * (refazer conta) e não conta as deixadas em branco.
 */
export async function respondidasNoConcurso(cargoId: string | null): Promise<{ total: number; certas: number; concurso: string } | null> {
  const db = await cliente();
  if (!db || !cargoId) return null;
  const usuario = await exigirUsuario("/painel/desempenho");
  const { editais } = await catalogo();
  const edital = editais.find((e) => e.id === cargoId);
  if (!edital || !edital.simulados.length) return null;
  const { data: tentativas } = await db
    .from("tentativas")
    .select("id")
    .eq("usuario_id", usuario.id)
    .in("simulado_id", edital.simulados)
    .not("entregue_em", "is", null);
  const ids = (tentativas ?? []).map((t) => t.id as string);
  if (!ids.length) return { total: 0, certas: 0, concurso: edital.orgaoCurto };
  const contar = (soCertas: boolean) => {
    let q = db.from("respostas").select("questao_id", { count: "exact", head: true }).in("tentativa_id", ids).not("letra", "is", null);
    if (soCertas) q = q.eq("correta", true);
    return q;
  };
  const [{ count: total }, { count: certas }] = await Promise.all([contar(false), contar(true)]);
  return { total: total ?? 0, certas: certas ?? 0, concurso: edital.orgaoCurto };
}

export type DesempenhoConcurso = {
  concurso: string;
  cargo: string;
  /** Última entrega de cada simulado do concurso, na ordem do concurso. */
  notas: { rotulo: string; titulo: string; pontos: number; max: number; pct: number }[];
  /** Mínimo do edital em fração (0,5 = metade) e o texto dele, quando o cargo tem regra. */
  minimo: { fracao: number; texto: string } | null;
  materias: { nome: string; questoes: number; acertos: number; pct: number; tempoMedioSeg: number | null; subtopicos: { nome: string; questoes: number; pct: number }[] }[];
  entregues: number;
  /** Última entrega do concurso e a diferença para a anterior (em pontos percentuais). */
  ultima: { titulo: string; pct: number; pontos: number; max: number; variacao: number | null } | null;
  feitos: { total: number; gratis: number; comprados: number };
};

/**
 * Desempenho só nos simulados do concurso escolhido (Hugo, 30/12): trocar o concurso no seletor
 * mostra o desempenho do outro. Notas por simulado (última entrega de cada) e acertos e tempo por matéria.
 */
export async function desempenhoDoConcurso(cargoId: string | null): Promise<DesempenhoConcurso | null> {
  const db = await cliente();
  if (!db || !cargoId) return null;
  const usuario = await exigirUsuario("/painel/desempenho");
  const [{ editais }, simulados] = await Promise.all([catalogo(), simuladosDoBanco(db)]);
  const edital = editais.find((e) => e.id === cargoId);
  if (!edital) return null;
  const ids = edital.simulados;
  const vazio: DesempenhoConcurso = {
    concurso: edital.orgaoCurto,
    cargo: edital.cargo,
    notas: [],
    minimo: null,
    materias: [],
    entregues: 0,
    ultima: null,
    feitos: { total: 0, gratis: 0, comprados: 0 },
  };
  if (!ids.length) return vazio;
  const [{ data: tentativas }, { data: linhas }, { data: cargo }, { data: acessos }] = await Promise.all([
    db
      .from("tentativas")
      .select("simulado_id, entregue_em, nota, acertos, erros, em_branco, pontos")
      .eq("usuario_id", usuario.id)
      .in("simulado_id", ids)
      .not("entregue_em", "is", null)
      .order("entregue_em"),
    db
      .from("desempenho_simulado_materias")
      .select("disciplina, subtopico, ordem, questoes, acertos, tempo_soma_seg, com_tempo")
      .eq("usuario_id", usuario.id)
      .in("simulado_id", ids),
    db.from("cargos").select("regra_aprovacao").eq("id", cargoId).maybeSingle(),
    db.from("acessos").select("simulado_id, origem").eq("usuario_id", usuario.id).in("simulado_id", ids),
  ]);
  const entregues = (tentativas ?? []) as { simulado_id: string; nota: number; acertos: number | null; erros: number | null; em_branco: number | null; pontos: number | null }[];
  const ultima = new Map(entregues.map((t) => [t.simulado_id, t]));
  const titulo = new Map(simulados.map((s) => [s.id, s.titulo]));
  const notas = ids
    .filter((id) => ultima.has(id))
    .map((id) => {
      const t = ultima.get(id)!;
      const max = Number(t.acertos ?? 0) + Number(t.erros ?? 0) + Number(t.em_branco ?? 0);
      const n = (titulo.get(id) ?? "").match(/\d+/)?.[0] ?? String(ids.indexOf(id) + 1);
      return { rotulo: `S${n}`, titulo: titulo.get(id) ?? `Simulado ${n}`, pontos: Number(t.pontos ?? t.acertos ?? 0), max, pct: Math.max(0, Math.round(Number(t.nota))) };
    });
  const regra = (cargo as { regra_aprovacao: { criterio?: string; minTotal?: number } | null } | null)?.regra_aprovacao;
  const texto = regra?.criterio?.match(/^m[ií]nimo[^:]*:\s*(.+)$/i)?.[1]?.trim();
  const minimo = regra?.minTotal && texto ? { fracao: Number(regra.minTotal), texto } : null;

  type Soma = { questoes: number; acertos: number; tempo: number; comTempo: number };
  const porMateria = new Map<string, Soma & { subs: Map<string, Soma & { ordem: number }> }>();
  for (const l of (linhas ?? []) as { disciplina: string; subtopico: string | null; ordem: number | null; questoes: number; acertos: number; tempo_soma_seg: number; com_tempo: number }[]) {
    const m = porMateria.get(l.disciplina) ?? { questoes: 0, acertos: 0, tempo: 0, comTempo: 0, subs: new Map() };
    m.questoes += l.questoes;
    m.acertos += l.acertos;
    m.tempo += l.tempo_soma_seg;
    m.comTempo += l.com_tempo;
    if (l.subtopico) {
      const s = m.subs.get(l.subtopico) ?? { questoes: 0, acertos: 0, tempo: 0, comTempo: 0, ordem: l.ordem ?? 0 };
      s.questoes += l.questoes;
      s.acertos += l.acertos;
      m.subs.set(l.subtopico, s);
    }
    porMateria.set(l.disciplina, m);
  }
  const pct = (a: number, q: number) => (q ? Math.round((100 * a) / q) : 0);
  const materias = [...porMateria.entries()]
    .map(([nome, m]) => ({
      nome,
      questoes: m.questoes,
      acertos: m.acertos,
      pct: pct(m.acertos, m.questoes),
      tempoMedioSeg: m.comTempo ? m.tempo / m.comTempo : null,
      subtopicos: [...m.subs.entries()]
        .sort((a, b) => a[1].ordem - b[1].ordem)
        .map(([n, s]) => ({ nome: n, questoes: s.questoes, pct: pct(s.acertos, s.questoes) })),
    }))
    .sort((a, b) => b.pct - a.pct);
  const [ult, pen] = [entregues.at(-1), entregues.at(-2)];
  const ponto = (t: (typeof entregues)[number]) => ({
    pontos: Number(t.pontos ?? t.acertos ?? 0),
    max: Number(t.acertos ?? 0) + Number(t.erros ?? 0) + Number(t.em_branco ?? 0),
  });
  const ultimaEntrega = ult
    ? {
        titulo: titulo.get(ult.simulado_id) ?? "Simulado",
        pct: Math.round(Number(ult.nota)),
        ...ponto(ult),
        variacao: pen ? Math.round(Number(ult.nota) - Number(pen.nota)) : null,
      }
    : null;
  const origem = new Map(((acessos ?? []) as { simulado_id: string; origem: string }[]).map((a) => [a.simulado_id, a.origem]));
  const feitosIds = [...new Set(entregues.map((t) => t.simulado_id))];
  const feitos = {
    total: feitosIds.length,
    gratis: feitosIds.filter((id) => origem.get(id) === "gratis").length,
    comprados: feitosIds.filter((id) => origem.get(id) === "compra").length,
  };
  return { ...vazio, notas, minimo, materias, entregues: entregues.length, ultima: ultimaEntrega, feitos };
}
