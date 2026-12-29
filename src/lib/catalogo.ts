import { hojeBrasilia } from "@/lib/datas";
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { COLUNAS_SIMULADO, paraSimulado, type LinhaSimulado } from "./banco";
import type { Carreira, Edital, Simulado } from "./dados";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabaseConfigurado } from "./supabase/config";

/**
 * Catálogo público da página inicial: concursos e simulados publicados (cada um com seu preço).
 * Tudo vem do banco (nada de dados de exemplo). Não depende de quem está logado,
 * então fica em cache e é renovado a cada minuto.
 *
 * A lista é por cargo (um edital pode ter vários, ex.: PC PE Agente e Escrivão).
 * Um cargo aparece quando tem simulado publicado, ou quando o concurso e o cargo estão
 * marcados como visíveis (concursos.visivel e cargos.visivel); sem simulado, aparece como "Simulado em breve".
 */
export type Catalogo = {
  editais: Edital[];
  /** Carreiras do menu, cada uma com todos os seus órgãos (tabelas carreiras e orgaos). */
  carreiras: Carreira[];
  simulados: Simulado[];
  /** Simulado de exemplo grátis (simulados.exemplo), fora da lista de concursos; null se não há. */
  exemplo: Simulado | null;
  /** Menor preço de um simulado no site (para "R$ X por simulado"); null se não há simulado. */
  precoAvulso: number | null;
};

const VAZIO: Catalogo = { editais: [], carreiras: [], simulados: [], exemplo: null, precoAvulso: null };

type LinhaCargo = {
  id: string;
  nome: string;
  vagas: number | null;
  data_prova: string | null;
  formato: string | null;
  visivel: boolean;
  concursos: {
    orgao: string;
    orgao_curto: string;
    orgaos: { nome_curto: string | null } | null;
    previa: boolean;
    status: Edital["status"] | null;
    uf: string | null;
    situacao: Edital["situacao"];
    inscricoes_ate: string | null;
    visivel: boolean;
    orgao_id: string | null;
    etiqueta: string | null;
    aviso: string | null;
    bancas: { id: string; nome: string } | null;
  };
};

function data(iso: string | null) {
  if (!iso) return "a definir";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export async function catalogo(): Promise<Catalogo> {
  if (!supabaseConfigurado) return VAZIO;
  return (await catalogoDoBanco()) ?? VAZIO;
}

async function catalogoDoBanco(): Promise<Catalogo | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");

  // Cliente sem sessão: só enxerga o que é público (a RLS devolve apenas simulados publicados).
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [cargos, simulados, participantes, carreiras, orgaos, medias, subs] = await Promise.all([
    db
      .from("cargos")
      .select(
        "id, nome, vagas, data_prova, formato, visivel, concursos!inner ( orgao, orgao_curto, orgaos ( nome_curto ), uf, situacao, inscricoes_ate, visivel, previa, status, orgao_id, etiqueta, aviso, bancas ( id, nome ) )",
      ),
    db.from("simulados").select(`cargo_id, ${COLUNAS_SIMULADO}`).order("criado_em"),
    db.rpc("participantes_simulados"),
    db.from("carreiras").select("id, nome").order("ordem"),
    db.from("orgaos").select("id, sigla, nome, uf, carreira_id").order("uf", { nullsFirst: true }).order("sigla"),
    db.rpc("medias_avaliacoes"),
    db.rpc("subtopicos_simulados"),
  ]);
  const erro = cargos.error ?? simulados.error;
  if (erro) {
    console.error("Catálogo: falha ao ler o Supabase", erro);
    return null;
  }

  const qtd = new Map(
    ((participantes.data ?? []) as { simulado_id: string; participantes: number }[]).map((p) => [
      p.simulado_id,
      p.participantes,
    ]),
  );
  const todas = simulados.data as unknown as (LinhaSimulado & { cargo_id: string })[];
  // O simulado de exemplo não pertence a nenhum concurso da lista: sai daqui e vai para `exemplo`.
  const linhas = todas.filter((l) => !l.exemplo);
  const cargosDeExemplo = new Set(todas.filter((l) => l.exemplo).map((l) => l.cargo_id));

  const porCargo = new Map<string, string[]>();
  linhas.forEach((l) => porCargo.set(l.cargo_id, [...(porCargo.get(l.cargo_id) ?? []), l.id]));

  // Primeiro os cargos com simulado; depois os "em breve". Dentro de cada grupo, vem antes quem tem prova
  // marcada daqui para a frente, depois quem ainda está com inscrições abertas; inscrições encerradas
  // e prova sem data vão para o fim. Assim a página não abre num concurso que já fechou.
  const soPreEdital = (cargo: string) => {
    const ls = linhas.filter((l) => l.cargo_id === cargo);
    return ls.length > 0 && ls.every((l) => l.fase === "pre-edital");
  };
  const hoje = hojeBrasilia(Date.now());
  // Nome curto do órgão vem da tabela orgaos; concursos.orgao_curto só quando o concurso não tem órgão.
  const curto = (g: LinhaCargo) => g.concursos.orgaos?.nome_curto || g.concursos.orgao_curto;
  const etapa = (g: LinhaCargo) =>
    g.data_prova && g.data_prova >= hoje ? 0 : g.concursos.inscricoes_ate && g.concursos.inscricoes_ate >= hoje ? 1 : 2;
  const editais = (cargos.data as unknown as LinhaCargo[])
    .filter((g) => !cargosDeExemplo.has(g.id) && (porCargo.has(g.id) || (g.visivel && (g.concursos.visivel || g.concursos.previa))))
    .sort(
      (a, b) =>
        Number(porCargo.has(b.id)) - Number(porCargo.has(a.id)) ||
        etapa(a) - etapa(b) ||
        (a.data_prova ?? "9999").localeCompare(b.data_prova ?? "9999") ||
        (a.concursos.inscricoes_ate ?? "9999").localeCompare(b.concursos.inscricoes_ate ?? "9999") ||
        curto(a).localeCompare(curto(b), "pt-BR") ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .map(
      (g): Edital => ({
        id: g.id,
        orgao: g.concursos.orgao,
        orgaoCurto: curto(g),
        cargo: g.nome,
        // Concurso só autorizado ainda não tem banca: a do simulado-base (edital antigo) não aparece como se fosse a dele.
        banca: g.concursos.status === "autorizado" ? "" : (g.concursos.bancas?.nome ?? ""),
        bancaId: g.concursos.status === "autorizado" ? undefined : g.concursos.bancas?.id,
        uf: g.concursos.uf ?? "",
        // Concurso só com simulados pré-edital ainda não tem edital: aparece como "pré-edital", não "aberto".
        situacao: soPreEdital(g.id) ? "previsto" : g.concursos.situacao,
        dataProva: data(g.data_prova),
        inscricoesAte: g.concursos.inscricoes_ate ? data(g.concursos.inscricoes_ate) : undefined,
        formato: g.formato ?? "a definir",
        simulados: porCargo.get(g.id) ?? [],
        orgaoId: g.concursos.orgao_id ?? undefined,
        status: g.concursos.status ?? undefined,
        etiqueta: g.concursos.etiqueta ?? undefined,
        aviso: g.concursos.aviso ?? undefined,
        vagas: g.vagas ?? undefined,
        // Data de inscrição já passou (dia de Brasília): o site mostra "inscrições encerradas".
        inscricoesEncerradas: Boolean(g.concursos.inscricoes_ate && g.concursos.inscricoes_ate < hoje),
      }),
    );

  // Sem as tabelas de carreiras (ou com erro), o menu some e o resto da página continua.
  const listaOrgaos = (orgaos.data ?? []) as { id: string; sigla: string; nome: string; uf: string | null; carreira_id: string }[];
  const menu: Carreira[] = ((carreiras.data ?? []) as { id: string; nome: string }[]).map((c) => ({
    id: c.id,
    nome: c.nome,
    orgaos: listaOrgaos
      .filter((o) => o.carreira_id === c.id)
      .map((o) => ({ id: o.id, sigla: o.sigla, nome: o.nome, uf: o.uf ?? "" })),
  }));

  // Média de estrelas (a função só devolve simulados com 5+ avaliações).
  const notas = new Map(
    ((medias.data ?? []) as { simulado_id: string; media: number; total: number }[]).map((m) => [
      m.simulado_id,
      { media: Number(m.media), total: m.total },
    ]),
  );
  const comNota = (s: Simulado): Simulado => (notas.has(s.id) ? { ...s, avaliacao: notas.get(s.id) } : s);

  // Subtópicos de cada matéria por simulado (ex.: História → História de Pernambuco).
  // A RPC devolve um objeto só ({"simulado|disciplina": [nomes]}), porque listas da API param em 1.000 linhas.
  const subtopicos = new Map<string, string[]>(Object.entries((subs.data ?? {}) as Record<string, string[]>));
  const precos = linhas.map((l) => l.preco_centavos);
  return {
    editais,
    carreiras: menu,
    simulados: linhas.map((l) => {
      const s = paraSimulado(l, qtd.get(l.id) ?? 0, subtopicos);
      return comNota(s.dataProva === "[DATA]" ? { ...s, dataProva: "a definir" } : s);
    }),
    // Hugo (22/12): o teste genérico saiu; o grátis agora é o 1º simulado do cargo escolhido (resgatar_primeiro_gratis).
    exemplo: null,
    precoAvulso: precos.length ? Math.min(...precos) / 100 : null,
  };
}
