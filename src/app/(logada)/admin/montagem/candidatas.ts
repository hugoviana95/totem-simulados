import "server-only";
import type { criarClienteAdmin } from "@/lib/supabase/admin";
import type { Candidata } from "./regras";

/** Candidatas: questões aprovadas, com banca, estado de origem e os cargos em que já estão. */
export async function candidatas(db: NonNullable<ReturnType<typeof criarClienteAdmin>>): Promise<Candidata[]> {
  const [{ data: qs }, { data: sqs }, { data: sims }] = await Promise.all([
    db.from("questoes").select("id, disciplina_id, dificuldade, origem, simulado_id").eq("curadoria", "aprovada"),
    db.from("simulado_questoes").select("questao_id, simulado_id"),
    db.from("simulados").select("id, cargo_id, concursos ( orgaos ( uf ) )"),
  ]);
  const cargoDe = new Map((sims ?? []).map((s) => [s.id as string, s.cargo_id as string]));
  const ufDe = new Map(
    (sims ?? []).map((s) => [s.id as string, ((s.concursos as unknown as { orgaos: { uf: string | null } | null } | null)?.orgaos?.uf ?? null) as string | null]),
  );
  const cargos = new Map<string, string[]>();
  for (const l of sqs ?? []) {
    const c = cargoDe.get(l.simulado_id as string);
    if (c) cargos.set(l.questao_id as string, [...(cargos.get(l.questao_id as string) ?? []), c]);
  }
  return (qs ?? []).map((q) => ({
    id: q.id as string,
    disciplina_id: q.disciplina_id as string,
    dificuldade: q.dificuldade as string | null,
    banca: ((q.origem as { banca?: string } | null)?.banca ?? "") as string,
    uf: ufDe.get(q.simulado_id as string) ?? null,
    cargos: cargos.get(q.id as string) ?? [],
  }));
}

