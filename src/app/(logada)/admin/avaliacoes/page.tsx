import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Cartao, Container } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { TIPOS_ERRO } from "@/app/(logada)/simulados/[id]/resultado/tipos-erro";
import { marcarPedidoResolvido, marcarResolvido } from "./acoes";

export const metadata: Metadata = { title: "Avaliações e erros" };

const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

type Pedido = { id: number; orgao: string; cargo: string | null; uf: string | null; resolvido: boolean; criado_em: string };

type Sim = {
  titulo: string;
  cargos: { nome: string } | null;
  concursos: { orgao_curto: string | null; orgaos: { nome_curto: string | null } | null } | null;
};

/** "PM SP · Aluno-Soldado PM de 2ª Classe · Simulado 2": o título sozinho não diz de que concurso é. */
function rotulo(s: Sim | null | undefined, reserva = "?") {
  if (!s) return reserva;
  return [s.concursos?.orgaos?.nome_curto ?? s.concursos?.orgao_curto, s.cargos?.nome, s.titulo].filter(Boolean).join(" · ");
}

type Avaliacao = {
  simulado_id: string;
  estrelas: number;
  comentario: string | null;
  atualizado_em: string;
  simulados: Sim | null;
  perfis: { nome: string | null; email: string | null } | null;
};
type Erro = {
  id: number;
  questao_id: string;
  tipo: keyof typeof TIPOS_ERRO;
  descricao: string | null;
  resolvido: boolean;
  criado_em: string;
  questoes: { numero: number; simulados: Sim | null } | null;
  perfis: { nome: string | null; email: string | null } | null;
};

async function Conteudo() {
  await exigirAdmin("/admin/avaliacoes");
  const supabase = await criarClienteServidor();
  const [av, er, pe] = await Promise.all([
    supabase
      .from("avaliacoes")
      .select(
        "simulado_id, estrelas, comentario, atualizado_em, simulados ( titulo, cargos ( nome ), concursos ( orgao_curto, orgaos ( nome_curto ) ) ), perfis ( nome, email )",
      )
      .order("atualizado_em", { ascending: false })
      .limit(200),
    supabase
      .from("erros_reportados")
      .select(
        "id, questao_id, tipo, descricao, resolvido, criado_em, questoes ( numero, simulados!questoes_simulado_id_fkey ( titulo, cargos ( nome ), concursos ( orgao_curto, orgaos ( nome_curto ) ) ) ), perfis ( nome, email )",
      )
      .order("resolvido")
      .order("criado_em", { ascending: false })
      .limit(200),
    supabase
      .from("pedidos_inclusao")
      .select("id, orgao, cargo, uf, resolvido, criado_em")
      .order("resolvido")
      .order("criado_em", { ascending: false })
      .limit(300),
  ]);
  const pedidos = (pe.data ?? []) as Pedido[];
  // Quantas vezes cada concurso foi pedido (sem acento e maiúsculas).
  const chave = (p: Pedido) =>
    `${p.orgao} ${p.cargo ?? ""}`
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/\s+/g, " ")
      .trim();
  const vezes = new Map<string, number>();
  for (const p of pedidos) if (!p.resolvido) vezes.set(chave(p), (vezes.get(chave(p)) ?? 0) + 1);
  const avaliacoes = (av.data ?? []) as unknown as Avaliacao[];
  const erros = (er.data ?? []) as unknown as Erro[];

  // Média por simulado (todas as avaliações, mesmo abaixo de 5).
  const porSimulado = new Map<string, { titulo: string; soma: number; total: number }>();
  for (const a of avaliacoes) {
    const m = porSimulado.get(a.simulado_id) ?? { titulo: rotulo(a.simulados, a.simulado_id), soma: 0, total: 0 };
    m.soma += a.estrelas;
    m.total++;
    porSimulado.set(a.simulado_id, m);
  }

  return (
    <>
      <h1 className="text-[32px] font-bold tracking-tight">Avaliações, erros e pedidos</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Pedidos de concurso ({pedidos.filter((p) => !p.resolvido).length} abertos)</h2>
        {pedidos.length === 0 ? (
          <p className="text-sm text-muted">Nenhum pedido ainda.</p>
        ) : (
          <Cartao className="divide-y divide-line">
            {pedidos.map((p) => (
              <div
                key={p.id}
                className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 ${p.resolvido ? "opacity-60" : ""}`}
              >
                <div className="flex min-w-0 flex-col gap-1 text-sm">
                  <span className="font-medium">
                    {[p.orgao, p.cargo, p.uf].filter(Boolean).join(" · ")}
                    {!p.resolvido && (vezes.get(chave(p)) ?? 0) > 1 && (
                      <span className="text-muted tabular-nums"> · pedido {vezes.get(chave(p))} vezes</span>
                    )}
                  </span>
                  <span className="text-sm text-muted">{data.format(new Date(p.criado_em))}</span>
                </div>
                <form action={marcarPedidoResolvido.bind(null, p.id, !p.resolvido)}>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg border border-botao-borda bg-botao px-3 py-2 text-sm hover:bg-botao-hover"
                  >
                    {p.resolvido ? "Reabrir" : "Marcar resolvido"}
                  </button>
                </form>
              </div>
            ))}
          </Cartao>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Erros reportados ({erros.filter((e) => !e.resolvido).length} abertos)</h2>
        {erros.length === 0 ? (
          <p className="text-sm text-muted">Nenhum erro reportado ainda.</p>
        ) : (
          <Cartao className="divide-y divide-line">
            {erros.map((e) => (
              <div
                key={e.id}
                className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 ${e.resolvido ? "opacity-60" : ""}`}
              >
                <div className="flex min-w-0 flex-col gap-1 text-sm">
                  <span className="font-medium">
                    {rotulo(e.questoes?.simulados)} · Q{String(e.questoes?.numero ?? "?").padStart(2, "0")} · {TIPOS_ERRO[e.tipo]}
                  </span>
                  {e.descricao && <span className="whitespace-pre-line">{e.descricao}</span>}
                  <span className="text-sm text-muted">
                    {e.perfis?.nome || e.perfis?.email || "conta excluída"} · {data.format(new Date(e.criado_em))} ·{" "}
                    {e.questao_id}
                  </span>
                </div>
                <form action={marcarResolvido.bind(null, e.id, !e.resolvido)}>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg border border-botao-borda bg-botao px-3 py-2 text-sm hover:bg-botao-hover"
                  >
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
                  <span className="text-warn">★</span> {(m.soma / m.total).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}{" "}
                  · {m.total} avaliaç{m.total > 1 ? "ões" : "ão"}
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
                  <span className="text-line">{"★".repeat(5 - a.estrelas)}</span> · {rotulo(a.simulados, a.simulado_id)}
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
