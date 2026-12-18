import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { COLUNAS_SIMULADO, paraSimulado, type LinhaSimulado } from "./banco";
import type { Edital, Pacote, Simulado } from "./dados";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabaseConfigurado } from "./supabase/config";

/**
 * Catálogo público da página inicial: concursos, simulados publicados e pacotes.
 * Tudo vem do banco (nada de dados de exemplo). Não depende de quem está logado,
 * então fica em cache e é renovado a cada minuto.
 *
 * A lista é por cargo (um edital pode ter vários, ex.: PC PE Agente e Escrivão).
 * Um cargo aparece quando tem simulado publicado, ou quando o concurso e o cargo estão
 * marcados como visíveis (concursos.visivel e cargos.visivel); sem simulado, aparece como "Simulado em breve".
 */
export type Catalogo = { editais: Edital[]; simulados: Simulado[]; pacotes: Pacote[] };

const VAZIO: Catalogo = { editais: [], simulados: [], pacotes: [] };

type LinhaCargo = {
  id: string;
  nome: string;
  data_prova: string | null;
  formato: string | null;
  visivel: boolean;
  concursos: {
    orgao: string;
    orgao_curto: string;
    uf: string | null;
    situacao: Edital["situacao"];
    inscricoes_ate: string | null;
    visivel: boolean;
    bancas: { nome: string } | null;
  };
};

type LinhaPacote = {
  id: string;
  nome: string;
  creditos: number;
  preco_centavos: number | null;
  destaque: boolean;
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

  const [cargos, simulados, participantes, pacotes] = await Promise.all([
    db
      .from("cargos")
      .select(
        "id, nome, data_prova, formato, visivel, concursos!inner ( orgao, orgao_curto, uf, situacao, inscricoes_ate, visivel, bancas ( nome ) )",
      ),
    db.from("simulados").select(`cargo_id, ${COLUNAS_SIMULADO}`).order("criado_em"),
    db.rpc("participantes_simulados"),
    db.from("pacotes").select("id, nome, creditos, preco_centavos, destaque").eq("ativo", true).order("ordem"),
  ]);
  const erro = cargos.error ?? simulados.error ?? pacotes.error;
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
  const linhas = simulados.data as unknown as (LinhaSimulado & { cargo_id: string })[];

  const porCargo = new Map<string, string[]>();
  linhas.forEach((l) => porCargo.set(l.cargo_id, [...(porCargo.get(l.cargo_id) ?? []), l.id]));

  // Primeiro os cargos com simulado; depois os "em breve", pelo prazo de inscrição mais próximo.
  const editais = (cargos.data as unknown as LinhaCargo[])
    .filter((g) => porCargo.has(g.id) || (g.visivel && g.concursos.visivel))
    .sort(
      (a, b) =>
        Number(porCargo.has(b.id)) - Number(porCargo.has(a.id)) ||
        (a.concursos.inscricoes_ate ?? "9999").localeCompare(b.concursos.inscricoes_ate ?? "9999") ||
        a.concursos.orgao_curto.localeCompare(b.concursos.orgao_curto, "pt-BR") ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .map(
      (g): Edital => ({
        id: g.id,
        orgao: g.concursos.orgao,
        orgaoCurto: g.concursos.orgao_curto,
        cargo: g.nome,
        banca: g.concursos.bancas?.nome ?? "",
        uf: g.concursos.uf ?? "",
        situacao: g.concursos.situacao,
        dataProva: data(g.data_prova),
        inscricoesAte: g.concursos.inscricoes_ate ? data(g.concursos.inscricoes_ate) : undefined,
        formato: g.formato ?? "a definir",
        simulados: porCargo.get(g.id) ?? [],
      }),
    );

  return {
    editais,
    simulados: linhas.map((l) => {
      const s = paraSimulado(l, qtd.get(l.id) ?? 0);
      return s.dataProva === "[DATA]" ? { ...s, dataProva: "a definir" } : s;
    }),
    pacotes: (pacotes.data as LinhaPacote[]).map((p) => ({
      id: p.id,
      nome: p.nome,
      creditos: p.creditos,
      preco: p.preco_centavos == null ? null : p.preco_centavos / 100,
      destaque: p.destaque,
    })),
  };
}
