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
 * Um concurso aparece quando tem simulado publicado ou quando está marcado como
 * visível no banco (concursos.visivel); sem simulado, aparece como "Simulado em breve".
 */
export type Catalogo = { editais: Edital[]; simulados: Simulado[]; pacotes: Pacote[] };

const VAZIO: Catalogo = { editais: [], simulados: [], pacotes: [] };

type LinhaConcurso = {
  id: string;
  orgao: string;
  orgao_curto: string;
  cargo: string;
  uf: string | null;
  situacao: Edital["situacao"];
  inscricoes_ate: string | null;
  data_prova: string | null;
  formato: string | null;
  visivel: boolean;
  bancas: { nome: string } | null;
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

  const [concursos, simulados, participantes, pacotes] = await Promise.all([
    db
      .from("concursos")
      .select(
        "id, orgao, orgao_curto, cargo, uf, situacao, inscricoes_ate, data_prova, formato, visivel, bancas ( nome )",
      ),
    db.from("simulados").select(`concurso_id, ${COLUNAS_SIMULADO}`).order("criado_em"),
    db.rpc("participantes_simulados"),
    db.from("pacotes").select("id, nome, creditos, preco_centavos, destaque").eq("ativo", true).order("ordem"),
  ]);
  const erro = concursos.error ?? simulados.error ?? pacotes.error;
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
  const linhas = simulados.data as unknown as (LinhaSimulado & { concurso_id: string })[];

  const porConcurso = new Map<string, string[]>();
  linhas.forEach((l) => porConcurso.set(l.concurso_id, [...(porConcurso.get(l.concurso_id) ?? []), l.id]));

  // Primeiro os concursos com simulado; depois os "em breve", pelo prazo de inscrição mais próximo.
  const editais = (concursos.data as unknown as LinhaConcurso[])
    .filter((c) => porConcurso.has(c.id) || c.visivel)
    .sort(
      (a, b) =>
        Number(porConcurso.has(b.id)) - Number(porConcurso.has(a.id)) ||
        (a.inscricoes_ate ?? "9999").localeCompare(b.inscricoes_ate ?? "9999") ||
        a.orgao_curto.localeCompare(b.orgao_curto, "pt-BR"),
    )
    .map(
      (c): Edital => ({
        id: c.id,
        orgao: c.orgao,
        orgaoCurto: c.orgao_curto,
        cargo: c.cargo,
        banca: c.bancas?.nome ?? "",
        uf: c.uf ?? "",
        situacao: c.situacao,
        dataProva: data(c.data_prova),
        inscricoesAte: c.inscricoes_ate ? data(c.inscricoes_ate) : undefined,
        formato: c.formato ?? "a definir",
        simulados: porConcurso.get(c.id) ?? [],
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
