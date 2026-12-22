import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Cartao, Container } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { TIPOS_ERRO } from "@/app/simulados/[id]/resultado/tipos-erro";
import { marcarResolvido } from "./acoes";

export const metadata: Metadata = { title: "Avaliações e erros" };

const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

type Avaliacao = {
  simulado_id: string;
  estrelas: number;
  comentario: string | null;
  atualizado_em: string;
  simulados: { titulo: string } | null;
  perfis: { nome: string | null; email: string | null } | null;
};
type Erro = {
  id: number;
  questao_id: string;
  tipo: keyof typeof TIPOS_ERRO;
  descricao: string | null;
  resolvido: boolean;
  criado_em: string;
  questoes: { numero: number; simulados: { titulo: string } | null } | null;
  perfis: { nome: string | null; email: string | null } | null;
};

async function Conteudo() {
  await exigirAdmin();
  const supabase = await criarClienteServidor();
  const [av, er] = await Promise.all([
    supabase
      .from("avaliacoes")
      .select("simulado_id, estrelas, comentario, atualizado_em, simulados ( titulo ), perfis ( nome, email )")
      .order("atualizado_em", { ascending: false })
      .limit(200),
    supabase
      .from("erros_reportados")
      .select("id, questao_id, tipo, descricao, resolvido, criado_em, questoes ( numero, simulados ( titulo ) ), perfis ( nome, email )")
      .order("resolvido")
      .order("criado_em", { ascending: false })
      .limit(200),
  ]);
  const avaliacoes = (av.data ?? []) as unknown as Avaliacao[];
  const erros = (er.data ?? []) as unknown as Erro[];

  // Média por simulado (todas as avaliações, mesmo abaixo de 5).
  const porSimulado = new Map<string, { titulo: string; soma: number; total: number }>();
  for (const a of avaliacoes) {
    const m = porSimulado.get(a.simulado_id) ?? { titulo: a.simulados?.titulo ?? a.simulado_id, soma: 0, total: 0 };
    m.soma += a.estrelas;
    m.total++;
    porSimulado.set(a.simulado_id, m);
  }

  return (
    <>
      <h1 className="text-[32px] font-bold tracking-tight">Avaliações e erros</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Erros reportados ({erros.filter((e) => !e.resolvido).length} abertos)</h2>
        {erros.length === 0 ? (
          <p className="text-sm text-muted">Nenhum erro reportado ainda.</p>
        ) : (
          <Cartao className="divide-y divide-line">
            {erros.map((e) => (
              <div key={e.id} className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 ${e.resolvido ? "opacity-60" : ""}`}>
                <div className="flex min-w-0 flex-col gap-1 text-sm">
                  <span className="font-medium">
                    {e.questoes?.simulados?.titulo ?? "?"} · Q{String(e.questoes?.numero ?? "?").padStart(2, "0")} · {TIPOS_ERRO[e.tipo]}
                  </span>
                  {e.descricao && <span className="whitespace-pre-line">{e.descricao}</span>}
                  <span className="text-sm text-muted">
                    {e.perfis?.nome || e.perfis?.email || "conta excluída"} · {data.format(new Date(e.criado_em))} · {e.questao_id}
                  </span>
                </div>
                <form action={marcarResolvido.bind(null, e.id, !e.resolvido)}>
                  <button type="submit" className="cursor-pointer rounded-lg border border-line px-3 py-2 text-sm hover:bg-line">
                    {e.resolvido ? "Reabrir" : "Marcar resolvido"}
                  </button>
                </form>
              </div>
            ))}
          </Cartao>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Avaliações ({avaliacoes.length})</h2>
        {porSimulado.size > 0 && (
          <div className="flex flex-wrap gap-3">
            {[...porSimulado.values()].map((m) => (
              <Cartao key={m.titulo} className="flex flex-col gap-1 px-4 py-3 text-sm">
                <span className="font-medium">{m.titulo}</span>
                <span className="tabular-nums text-muted">
                  <span className="text-warn">★</span> {(m.soma / m.total).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} · {m.total} avaliaç{m.total > 1 ? "ões" : "ão"}
                  {m.total < 5 && " (média ainda oculta no site)"}
                </span>
              </Cartao>
            ))}
          </div>
        )}
        {avaliacoes.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma avaliação ainda.</p>
        ) : (
          <Cartao className="divide-y divide-line">
            {avaliacoes.map((a) => (
              <div key={`${a.simulado_id}-${a.atualizado_em}`} className="flex flex-col gap-1 px-4 py-3 text-sm">
                <span className="font-medium">
                  <span className="text-warn">{"★".repeat(a.estrelas)}</span>
                  <span className="text-line">{"★".repeat(5 - a.estrelas)}</span> · {a.simulados?.titulo ?? a.simulado_id}
                </span>
                {a.comentario && <span className="whitespace-pre-line">{a.comentario}</span>}
                <span className="text-sm text-muted">
                  {a.perfis?.nome || a.perfis?.email} · {data.format(new Date(a.atualizado_em))}
                </span>
              </div>
            ))}
          </Cartao>
        )}
      </section>
    </>
  );
}

export default function AvaliacoesPage() {
  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: "Administração", href: "/admin" }, { rotulo: "Avaliações e erros" }]} />
      <main>
        <Container className="flex flex-col gap-8 pt-10 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
