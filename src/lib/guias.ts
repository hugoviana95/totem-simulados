import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL, supabaseConfigurado } from "./supabase/config";

/**
 * Guia do cargo para /concursos/<cargo> e /prova/<concurso>, lido do banco
 * (colunas de `cargos` + tabela `guias`). Só dados conferidos no edital oficial.
 * Muda direto no banco, sem deploy: o cache renova a cada minuto, como o catálogo.
 */
export type Guia = {
  resumo: string;
  vagas?: string;
  salario?: string;
  escolaridade?: string;
  taxa?: string;
  requisitos?: string[];
  etapas?: string[];
  /** Edital de referência, mostrado no topo da página para não confundir com outros editais do mesmo órgão. */
  edital: { nome: string; data: string; url?: string; /** Cópia do PDF em public/editais/. */ pdf?: string };
};

type Linha = {
  vagas: number | null;
  vagas_detalhe: string | null;
  salario: string | null;
  escolaridade: string | null;
  taxa_inscricao: string | null;
  requisitos: string[] | null;
  guias: {
    resumo: string;
    etapas: string[] | null;
    edital_nome: string;
    edital_data: string;
    edital_url: string | null;
    edital_pdf: string | null;
  } | null;
};

export async function guiaDoCargo(cargoId: string): Promise<Guia | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  if (!supabaseConfigurado) return null;
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await db
    .from("cargos")
    .select("vagas, vagas_detalhe, salario, escolaridade, taxa_inscricao, requisitos, guias ( resumo, etapas, edital_nome, edital_data, edital_url, edital_pdf )")
    .eq("id", cargoId)
    .maybeSingle();
  const l = data as unknown as Linha | null;
  if (!l?.guias) return null;
  const g = l.guias;
  const vagas = l.vagas != null ? `${l.vagas.toLocaleString("pt-BR")}${l.vagas_detalhe ? ` (${l.vagas_detalhe})` : ""}` : undefined;
  return {
    resumo: g.resumo,
    vagas,
    salario: l.salario ?? undefined,
    escolaridade: l.escolaridade ?? undefined,
    taxa: l.taxa_inscricao ?? undefined,
    requisitos: l.requisitos ?? undefined,
    etapas: g.etapas ?? undefined,
    edital: { nome: g.edital_nome, data: g.edital_data, url: g.edital_url ?? undefined, pdf: g.edital_pdf ?? undefined },
  };
}

/** "30 de 60" (mínimo do edital, do critério da regra de aprovação do cargo). Sem regra ou sem ser mínimo do edital: null. */
export async function minimoDoCargo(cargoId: string): Promise<string | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");
  if (!supabaseConfigurado) return null;
  const db = createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await db.from("cargos").select("regra_aprovacao").eq("id", cargoId).maybeSingle();
  const criterio = (data as { regra_aprovacao: { criterio?: string } | null } | null)?.regra_aprovacao?.criterio ?? "";
  const m = criterio.match(/^m[ií]nimo do edital:\s*(.+)$/i);
  return m ? m[1].trim() : null;
}
