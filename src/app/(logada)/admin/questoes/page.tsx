import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EsqueletoLista } from "@/components/carregando";
import { Badge } from "@/components/shadcn/badge";
import { Toaster } from "@/components/shadcn/sonner";
import { Cartao, Container } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import type { Curadoria } from "./acoes";
import { AcoesQuestao, Filtros } from "./controles";

export const metadata: Metadata = { title: "Banco de questões" };

const POR_PAGINA = 20;
// "nao-conferida" = aprovada sem ninguém ter conferido (aprovação em lote de 23/12, curadoria_por vazio).
type Aba = Curadoria | "nao-conferida";
const STATUS: { valor: Aba; rotulo: string }[] = [
  { valor: "pendente", rotulo: "Pendentes" },
  { valor: "nao-conferida", rotulo: "Não conferidas" },
  { valor: "aprovada", rotulo: "Aprovadas" },
  { valor: "excluida", rotulo: "Excluídas" },
];
const DIFICULDADE: Record<string, string> = { facil: "Fácil", media: "Média", dificil: "Difícil" };

type Linha = {
  id: string;
  numero: number;
  prova: string | null;
  enunciado: string;
  gabarito: string;
  comentario: string | null;
  dificuldade: string | null;
  topico: string | null;
  origem: { banca?: string; concurso?: string; cargo?: string; autoria?: string } | null;
  curadoria: Curadoria;
  curadoria_por: string | null;
  simulado_id: string;
  disciplinas: { nome: string } | null;
  assuntos: { codigo: string; nome: string; subtopicos: { nome: string } | null } | null;
  textos_base: { titulo: string; conteudo: string } | null;
  simulados: { titulo: string; publicado: boolean } | null;
  alternativas: { letra: string; texto: string; justificativa: string | null }[];
};

type Params = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

async function Conteudo({ searchParams }: { searchParams: Promise<Params> }) {
  await exigirAdmin("/admin/questoes");
  const sp = await searchParams;
  const db = criarClienteAdmin();
  if (!db) return <p className="text-sm text-warn">Falta a SUPABASE_SECRET_KEY no servidor.</p>;

  const status = (um(sp.status) || "pendente") as Aba;
  const disciplina = um(sp.disciplina);
  const dificuldade = um(sp.dificuldade);
  const simulado = um(sp.simulado);
  // Subtópico (ex.: História de Pernambuco): só vale junto com a matéria dele.
  const { data: subtopicos } = disciplina
    ? await db.from("subtopicos").select("id, nome").eq("disciplina_id", disciplina).order("ordem")
    : { data: [] as { id: number; nome: string }[] };
  const subtopico = (subtopicos ?? []).some((t) => String(t.id) === um(sp.subtopico)) ? um(sp.subtopico) : "";
  const pagina = Math.max(1, Number(um(sp.pagina)) || 1);

  let consulta = db
    .from("questoes")
    .select(
      `id, numero, prova, enunciado, gabarito, comentario, dificuldade, topico, origem, curadoria, curadoria_por, simulado_id, disciplinas(nome), ${subtopico ? "assuntos!inner" : "assuntos"}(codigo, nome, subtopicos(nome)), textos_base(titulo, conteudo), simulados!questoes_simulado_id_fkey(titulo, publicado), alternativas(letra, texto, justificativa)`,
      { count: "exact" },
    )
    .eq("curadoria", status === "nao-conferida" ? "aprovada" : status);
  if (status === "nao-conferida") consulta = consulta.is("curadoria_por", null);
  if (disciplina) consulta = consulta.eq("disciplina_id", disciplina);
  if (subtopico) consulta = consulta.eq("assuntos.subtopico_id", Number(subtopico));
  if (dificuldade) consulta = consulta.eq("dificuldade", dificuldade);
  if (simulado) consulta = consulta.eq("simulado_id", simulado);

  const [{ data, count, error }, { data: disciplinas }, { data: simulados }, ...contagens] = await Promise.all([
    consulta.order("simulado_id").order("numero").range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1),
    db.from("disciplinas").select("id, nome").order("nome"),
    db.from("simulados").select("id, titulo").order("id"),
    ...STATUS.map((s) => {
      const q = db.from("questoes").select("id", { count: "exact", head: true }).eq("curadoria", s.valor === "nao-conferida" ? "aprovada" : s.valor);
      return s.valor === "nao-conferida" ? q.is("curadoria_por", null) : q;
    }),
  ]);
  if (error) return <p className="text-sm text-warn">Erro ao ler as questões: {error.message}. A migração de curadoria já foi aplicada?</p>;
  const lista = (data ?? []) as unknown as Linha[];
  const total = count ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (mudar: Params) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...mudar })) if (typeof v === "string" && v) p.set(k, v);
    return `?${p.toString()}`;
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {STATUS.map((s, i) => (
          <Link
            key={s.valor}
            href={link({ status: s.valor, pagina: undefined })}
            className={`rounded-lg border px-3 py-1.5 text-sm ${s.valor === status ? "border-botao-borda bg-botao font-medium" : "border-line text-muted hover:text-fg"}`}
          >
            {s.rotulo} <span className="tabular-nums">({contagens[i]?.count ?? 0})</span>
          </Link>
        ))}
      </div>

      <Filtros
        filtros={[
          { nome: "disciplina", rotulo: "Matéria", opcoes: [{ valor: "", rotulo: "Todas" }, ...(disciplinas ?? []).map((d) => ({ valor: d.id as string, rotulo: d.nome as string }))] },
          ...((subtopicos ?? []).length
            ? [{ nome: "subtopico", rotulo: "Subtópico", opcoes: [{ valor: "", rotulo: "Todos" }, ...(subtopicos ?? []).map((t) => ({ valor: String(t.id), rotulo: t.nome }))] }]
            : []),
          { nome: "dificuldade", rotulo: "Dificuldade", opcoes: [{ valor: "", rotulo: "Todas" }, ...Object.entries(DIFICULDADE).map(([valor, rotulo]) => ({ valor, rotulo }))] },
          { nome: "simulado", rotulo: "Simulado de origem", opcoes: [{ valor: "", rotulo: "Todos" }, ...(simulados ?? []).map((s) => ({ valor: s.id as string, rotulo: `${s.id}` }))] },
        ]}
      />

      <p className="text-sm text-muted tabular-nums">
        {total} {total === 1 ? "questão" : "questões"} · página {pagina} de {paginas}
      </p>

      {lista.length === 0 && (
        <Cartao className="p-6 text-sm text-muted">Nenhuma questão com esses filtros.</Cartao>
      )}

      <ul className="flex flex-col gap-4">
        {lista.map((q) => (
          <li key={q.id}>
            <Cartao className="flex flex-col gap-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="outline">{q.disciplinas?.nome ?? "—"}</Badge>
                {q.dificuldade && <Badge variant="outline">{DIFICULDADE[q.dificuldade] ?? q.dificuldade}</Badge>}
                {q.origem?.banca && <Badge variant="outline">{q.origem.banca}</Badge>}
                {q.simulados?.publicado && <Badge variant="outline" className="border-warn/40 text-warn">Em simulado publicado</Badge>}
                <span className="text-muted">
                  {q.simulado_id} · Q{String(q.numero).padStart(2, "0")}
                  {q.prova ? ` · ${q.prova}` : ""}
                </span>
              </div>
              {q.assuntos && (
                <p className="text-sm text-muted">
                  {q.assuntos.subtopicos ? `${q.assuntos.subtopicos.nome} · ` : ""}
                  {q.assuntos.codigo} · {q.assuntos.nome}
                  {q.topico ? ` · ${q.topico}` : ""}
                </p>
              )}
              {q.textos_base && (
                <details className="rounded-lg border border-line p-3 text-sm">
                  <summary className="cursor-pointer font-medium">{q.textos_base.titulo}</summary>
                  <p className="mt-2 whitespace-pre-line text-muted">{q.textos_base.conteudo}</p>
                </details>
              )}
              <p className="whitespace-pre-line">{q.enunciado}</p>
              <ol className="flex flex-col gap-2 text-sm">
                {[...q.alternativas].sort((a, b) => a.letra.localeCompare(b.letra)).map((a) => (
                  <li key={a.letra} className={`rounded-lg border p-3 ${a.letra === q.gabarito ? "border-ok/50" : "border-line"}`}>
                    <span className="font-semibold">{a.letra})</span> {a.texto}
                    {a.letra === q.gabarito && <span className="ml-2 text-xs font-medium text-ok">gabarito</span>}
                    {a.justificativa && <p className="mt-1 text-muted">{a.justificativa}</p>}
                  </li>
                ))}
              </ol>
              {q.comentario && (
                <p className="text-sm">
                  <span className="font-medium">Comentário: </span>
                  <span className="text-muted">{q.comentario}</span>
                </p>
              )}
              {q.origem && (
                <p className="text-xs text-muted">
                  Origem: {[q.origem.concurso, q.origem.cargo, q.origem.autoria].filter(Boolean).join(" · ")}
                </p>
              )}
              <AcoesQuestao id={q.id} status={q.curadoria} conferida={q.curadoria !== "aprovada" || q.curadoria_por != null} publicada={Boolean(q.simulados?.publicado)} />
            </Cartao>
          </li>
        ))}
      </ul>

      {paginas > 1 && (
        <div className="flex items-center justify-between text-sm">
          {pagina > 1 ? <Link href={link({ pagina: String(pagina - 1) })} className="hover:underline">← Anterior</Link> : <span />}
          {pagina < paginas ? <Link href={link({ pagina: String(pagina + 1) })} className="hover:underline">Próxima →</Link> : <span />}
        </div>
      )}
    </>
  );
}

export default function BancoDeQuestoes({ searchParams }: PageProps<"/admin/questoes">) {
  return (
    <main>
      <Toaster position="top-center" />
      <Container className="flex flex-col gap-6 pt-10 pb-16">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[32px] font-bold tracking-tight">Banco de questões</h1>
          <p className="text-sm text-muted">
            Confira cada questão e aprove ou exclua. Só as aprovadas entrarão em simulados novos. Excluir não tira a questão dos simulados em que ela já está.
          </p>
        </div>
        <Suspense fallback={<EsqueletoLista />}>
          <Conteudo searchParams={searchParams} />
        </Suspense>
      </Container>
    </main>
  );
}
