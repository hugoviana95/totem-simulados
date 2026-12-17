import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { COLUNAS_SIMULADO, dataBr, paraSimulado, type LinhaSimulado } from "./banco";
import { EDITAIS, SIMULADOS, type Edital, type Simulado } from "./dados";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabaseConfigurado } from "./supabase/config";

/**
 * Catálogo público da página inicial: concursos e simulados publicados.
 * Não depende de quem está logado, então fica em cache e é renovado a cada poucos minutos.
 *
 * Um concurso aparece quando tem simulado publicado ou quando está marcado como
 * visível no banco (concursos.visivel), e aí aparece como "em breve".
 */
export type Catalogo = { editais: Edital[]; simulados: Simulado[]; exemplo: boolean };

type LinhaConcurso = {
  id: string;
  orgao: string;
  orgao_curto: string;
  cargo: string;
  uf: string | null;
  situacao: Edital["situacao"];
  data_prova: string | null;
  formato: string | null;
  visivel: boolean;
  bancas: { nome: string } | null;
};

const EXEMPLO: Catalogo = { editais: EDITAIS, simulados: SIMULADOS, exemplo: true };

export async function catalogo(): Promise<Catalogo> {
  if (!supabaseConfigurado) return EXEMPLO;
  return (await catalogoDoBanco()) ?? EXEMPLO;
}

async function catalogoDoBanco(): Promise<Catalogo | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");

  // Cliente sem sessão: só enxerga o que é público (a RLS devolve apenas simulados publicados).
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [concursos, simulados, participantes] = await Promise.all([
    db
      .from("concursos")
      .select("id, orgao, orgao_curto, cargo, uf, situacao, data_prova, formato, visivel, bancas ( nome )"),
    db.from("simulados").select(`concurso_id, ${COLUNAS_SIMULADO}`).order("criado_em"),
    db.rpc("participantes_simulados"),
  ]);
  if (concursos.error || simulados.error) {
    console.error("Catálogo: falha ao ler o Supabase", concursos.error ?? simulados.error);
    return null;
  }

  const qtd = new Map(
    ((participantes.data ?? []) as { simulado_id: string; participantes: number }[]).map((p) => [
      p.simulado_id,
      p.participantes,
    ]),
  );
  const linhas = simulados.data as unknown as (LinhaSimulado & { concurso_id: string })[];
  const lista = linhas.map((l) => paraSimulado(l, qtd.get(l.id) ?? 0));

  const porConcurso = new Map<string, string[]>();
  linhas.forEach((l) => porConcurso.set(l.concurso_id, [...(porConcurso.get(l.concurso_id) ?? []), l.id]));

  // Primeiro os concursos com simulado, depois os "em breve"; dentro de cada grupo, a prova mais próxima.
  const editais = (concursos.data as unknown as LinhaConcurso[])
    .filter((c) => porConcurso.has(c.id) || c.visivel)
    .sort(
      (a, b) =>
        Number(porConcurso.has(b.id)) - Number(porConcurso.has(a.id)) ||
        (a.data_prova ?? "9999").localeCompare(b.data_prova ?? "9999") ||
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
        dataProva: dataBr(c.data_prova),
        formato: c.formato ?? "[FORMATO]",
        simulados: porConcurso.get(c.id) ?? [],
      }),
    );

  return { editais, simulados: lista, exemplo: false };
}
